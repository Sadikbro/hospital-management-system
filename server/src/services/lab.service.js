/**
 * Laboratory test requests and results (Module D, F-10, F-11).
 * @module services/lab
 */
const LabTest = require('../models/LabTest');
const LabTestRequest = require('../models/LabTestRequest');
const Patient = require('../models/Patient');
const auditService = require('./audit.service');
const { LAB_STATUS, ROLES } = require('../utils/constants');
const {
  NotFoundError, ValidationError, InvalidStatusError, ForbiddenError,
} = require('../utils/errors');

const L = LAB_STATUS;

/**
 * Allowed workflow steps, from the lab request state diagram (SDS 2.3).
 * @type {Object<string, string[]>}
 */
const LAB_TRANSITIONS = Object.freeze({
  [L.REQUESTED]: [L.SAMPLE_COLLECTED, L.CANCELLED],
  [L.SAMPLE_COLLECTED]: [L.IN_PROGRESS, L.REQUESTED],
  [L.IN_PROGRESS]: [L.COMPLETED, L.REQUESTED],
  [L.COMPLETED]: [],
  [L.CANCELLED]: [],
});

/**
 * Pure function: is a numeric result outside its reference range? (UC-11 step 4)
 * Non-numeric results, or tests without a range, are never flagged.
 * @param {string|number} value - Result value.
 * @param {{min: ?number, max: ?number}} [range] - Reference range.
 * @returns {boolean} True when out of range.
 */
function isAbnormal(value, range) {
  const n = Number(value);
  if (!range || Number.isNaN(n) || String(value).trim() === '') {
    return false;
  }
  const belowMin = range.min !== null && range.min !== undefined && n < range.min;
  const aboveMax = range.max !== null && range.max !== undefined && n > range.max;
  return belowMin || aboveMax;
}

/**
 * Applies a lab status change.
 * @param {object} request - Lab request.
 * @param {string} next - Target status.
 * @throws {InvalidStatusError} When not allowed.
 */
function changeLabStatus(request, next) {
  if (!(LAB_TRANSITIONS[request.status] || []).includes(next)) {
    throw new InvalidStatusError(`Cannot change lab test from ${request.status} to ${next}`);
  }
  const target = request;
  target.status = next;
}

/**
 * Lists the test catalogue.
 * @returns {Promise<object[]>} Lab tests.
 */
function listCatalog() {
  return LabTest.find().sort({ testName: 1 });
}

/**
 * Doctor requests one or more tests; one request is saved per test (UC-10).
 * @param {object} input - patientId, diagnosisId, testIds, reason, urgency.
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<object[]>} Saved requests.
 * @throws {ValidationError} A test is not in the catalogue (A1).
 */
async function requestTests(input, user) {
  const patient = await Patient.findById(input.patientId);
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  const tests = await LabTest.find({ _id: { $in: input.testIds } });
  if (tests.length !== input.testIds.length) {
    throw new ValidationError('One or more tests are not in the catalogue');
  }
  const requests = await LabTestRequest.insertMany(tests.map((t) => ({
    patientId: input.patientId,
    doctorId: user.doctorId,
    diagnosisId: input.diagnosisId || null,
    testId: t._id,
    reason: input.reason,
    urgency: input.urgency,
    status: L.REQUESTED,
  })));
  await Promise.all(requests.map((r) => auditService.log('LabTestRequest', r._id, 'CREATE', user.id)));
  return requests;
}

/**
 * Loads one request with its test details.
 * @param {string} id - Request ID.
 * @returns {Promise<object>} Request.
 */
async function getRequest(id) {
  const request = await LabTestRequest.findById(id).populate('testId');
  if (!request) {
    throw new NotFoundError('Lab request not found');
  }
  return request;
}

/**
 * Doctor cancels a request before the sample is collected (UC-10 A2).
 * @param {string} id - Request ID.
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<object>} Cancelled request.
 */
async function cancelRequest(id, user) {
  const request = await getRequest(id);
  if (String(request.doctorId) !== String(user.doctorId)) {
    throw new ForbiddenError('Only the requesting doctor can cancel this test');
  }
  changeLabStatus(request, L.CANCELLED);
  await request.save();
  await auditService.log('LabTestRequest', id, 'CANCEL', user.id);
  return request;
}

/**
 * Lab work queue or a doctor's/patient's requests, newest and urgent first.
 * @param {object} filters - status, patientId.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object[]>} Requests.
 */
function listRequests(filters, user) {
  const query = {};
  if (filters.status) {
    query.status = String(filters.status);
  }
  if (filters.patientId) {
    query.patientId = String(filters.patientId);
  }
  if (user.role === ROLES.DOCTOR && !filters.patientId) {
    query.doctorId = user.doctorId;
  }
  if (user.role === ROLES.PATIENT) {
    query.patientId = user.patientId;
    query.status = L.COMPLETED;
  }
  return LabTestRequest.find(query)
    .populate('testId')
    .populate('patientId', 'name patientNo')
    .populate('doctorId', 'name')
    .sort({ urgency: -1, createdAt: -1 });
}

/**
 * Technician marks the sample collected or the test in progress (UC-11 step 2).
 * @param {string} id - Request ID.
 * @param {string} status - SAMPLE_COLLECTED or IN_PROGRESS.
 * @param {object} user - Logged-in technician.
 * @returns {Promise<object>} Updated request.
 */
async function updateStatus(id, status, user) {
  const request = await getRequest(id);
  const old = request.status;
  changeLabStatus(request, status);
  await request.save();
  await auditService.log('LabTestRequest', id, 'STATUS_CHANGE', user.id, { status: old }, { status });
  return request;
}

/**
 * Enters or corrects a result before verification (UC-11 step 3, A1).
 * @param {string} id - Request ID.
 * @param {{resultValue: string, unit: string, remarks: string}} input - Result.
 * @param {object} user - Logged-in technician.
 * @returns {Promise<object>} Request with result and abnormal flag.
 */
async function enterResult(id, input, user) {
  const request = await getRequest(id);
  if (request.status !== L.IN_PROGRESS) {
    throw new InvalidStatusError('Results can only be entered while the test is in progress');
  }
  const old = request.result ? request.result.toObject() : null;
  request.result = {
    resultValue: input.resultValue,
    unit: input.unit || request.testId.unit,
    remarks: input.remarks || '',
    isAbnormal: isAbnormal(input.resultValue, request.testId.referenceRange),
    enteredBy: user.id,
  };
  await request.save();
  await auditService.log('LabTestResult', id, old ? 'CORRECT' : 'CREATE', user.id, old, input);
  return request;
}

/**
 * Verifies the result and completes the test so the doctor can see it (UC-11 step 5).
 * @param {string} id - Request ID.
 * @param {object} user - Logged-in technician.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {Promise<object>} Completed request.
 */
async function verifyResult(id, user, now = new Date()) {
  const request = await getRequest(id);
  if (!request.result) {
    throw new ValidationError('Enter a result before verifying');
  }
  changeLabStatus(request, L.COMPLETED);
  request.result.verifiedBy = user.id;
  request.result.verifiedAt = now;
  await request.save();
  await auditService.log('LabTestResult', id, 'VERIFY', user.id);
  return request;
}

/**
 * Rejects the sample and sends the request back for a new sample (UC-11 A2).
 * @param {string} id - Request ID.
 * @param {string} reason - Why the sample was rejected.
 * @param {object} user - Logged-in technician.
 * @returns {Promise<object>} Request back in REQUESTED.
 */
async function rejectSample(id, reason, user) {
  const request = await getRequest(id);
  changeLabStatus(request, L.REQUESTED);
  request.rejectReason = reason;
  request.result = null;
  await request.save();
  await auditService.log('LabTestRequest', id, 'REJECT_SAMPLE', user.id, null, { reason });
  return request;
}

module.exports = {
  LAB_TRANSITIONS,
  isAbnormal,
  changeLabStatus,
  listCatalog,
  requestTests,
  getRequest,
  cancelRequest,
  listRequests,
  updateStatus,
  enterResult,
  verifyResult,
  rejectSample,
};
