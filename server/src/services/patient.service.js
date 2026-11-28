/**
 * Patient registration and profile (Module A, F-02).
 * @module services/patient
 */
const Patient = require('../models/Patient');
const Diagnosis = require('../models/Diagnosis');
const Prescription = require('../models/Prescription');
const LabTestRequest = require('../models/LabTestRequest');
const Appointment = require('../models/Appointment');
const authService = require('./auth.service');
const { nextCode } = require('../utils/codes');
const { ROLES, LAB_STATUS } = require('../utils/constants');
const { ConflictError, NotFoundError, ForbiddenError } = require('../utils/errors');

/** Fields a patient may change on their own profile (contact details only). */
const PATIENT_EDITABLE_FIELDS = Object.freeze(['phone', 'email', 'address', 'emergencyContact']);

/**
 * Escapes text for use inside a RegExp.
 * @param {string} text - Raw text.
 * @returns {string} Safe pattern.
 */
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Looks for an existing patient with the same phone, or same name and birth date (UC-02 A1).
 * @param {{name: string, dateOfBirth: (string|Date), phone: string}} data - New patient data.
 * @returns {Promise<object|null>} Matching patient or null.
 */
async function findDuplicate({ name, dateOfBirth, phone }) {
  return Patient.findOne({
    $or: [
      { phone: String(phone) },
      { name: new RegExp(`^${escapeRegex(name)}$`, 'i'), dateOfBirth: new Date(dateOfBirth) },
    ],
  });
}

/**
 * Registers a patient and assigns a Patient ID.
 * @param {object} data - Validated patient fields (see patient.validator).
 * @param {object} [options] - Options.
 * @param {boolean} [options.force=false] - Save even if a possible duplicate exists.
 * @returns {Promise<object>} Saved patient.
 * @throws {ConflictError} A possible duplicate exists and force is false.
 */
async function createPatient(data, { force = false } = {}) {
  const { force: ignored, ...fields } = data;
  if (!force) {
    const duplicate = await findDuplicate(fields);
    if (duplicate) {
      throw new ConflictError('A patient with the same phone or name and birth date already exists', {
        duplicate: { _id: duplicate._id, patientNo: duplicate.patientNo, name: duplicate.name },
      });
    }
  }
  const patientNo = await nextCode(Patient, 'P');
  return Patient.create({ ...fields, patientNo });
}

/**
 * Self-registration: creates the patient record and a patient login.
 * @param {object} data - Patient fields plus username and password.
 * @returns {Promise<object>} Saved patient.
 */
async function registerSelf(data) {
  const { username, password, ...fields } = data;
  const patient = await createPatient(fields);
  const user = await authService.createUser(
    {
      username, password, name: patient.name, role: ROLES.PATIENT,
    },
    { patientId: patient._id },
  );
  patient.userId = user._id;
  await patient.save();
  return patient;
}

/**
 * Searches patients by name, phone or Patient ID.
 * @param {string} [query] - Search text.
 * @returns {Promise<object[]>} Up to 50 patients.
 */
async function searchPatients(query) {
  if (!query) {
    return Patient.find().sort({ createdAt: -1 }).limit(50);
  }
  const pattern = new RegExp(escapeRegex(query), 'i');
  return Patient.find({ $or: [{ name: pattern }, { phone: pattern }, { patientNo: pattern }] })
    .sort({ name: 1 }).limit(50);
}

/**
 * Makes sure a patient user only reaches their own record (FR-UC01-002).
 * @param {string} patientId - Requested patient.
 * @param {object} user - Logged-in user.
 * @throws {ForbiddenError} A patient asked for someone else's record.
 */
function assertCanAccess(patientId, user) {
  if (user.role === ROLES.PATIENT && String(user.patientId) !== String(patientId)) {
    throw new ForbiddenError('You can only view your own records');
  }
}

/**
 * Gets one patient.
 * @param {string} id - Patient ID.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Patient.
 */
async function getPatient(id, user) {
  assertCanAccess(id, user);
  const patient = await Patient.findById(id);
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  return patient;
}

/**
 * Updates a patient profile (UC-02 A2). Patients can only change contact details.
 * @param {string} id - Patient ID.
 * @param {object} changes - Validated changes.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Updated patient.
 */
async function updatePatient(id, changes, user) {
  const patient = await getPatient(id, user);
  const allowed = user.role === ROLES.PATIENT
    ? Object.fromEntries(Object.entries(changes)
      .filter(([key]) => PATIENT_EDITABLE_FIELDS.includes(key)))
    : changes;
  Object.assign(patient, allowed);
  await patient.save();
  return patient;
}

/**
 * Medical history: diagnoses, prescriptions, completed lab results and visits.
 * @param {string} id - Patient ID.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} History grouped by type.
 */
async function getHistory(id, user) {
  const patient = await getPatient(id, user);
  const labFilter = { patientId: id };
  if (user.role === ROLES.PATIENT) {
    labFilter.status = LAB_STATUS.COMPLETED;
  }
  const [diagnoses, prescriptions, labRequests, appointments] = await Promise.all([
    Diagnosis.find({ patientId: id }).populate('doctorId', 'name specialization').sort({ createdAt: -1 }),
    Prescription.find({ patientId: id }).populate('doctorId', 'name').sort({ createdAt: -1 }),
    LabTestRequest.find(labFilter).populate('testId').populate('doctorId', 'name').sort({ createdAt: -1 }),
    Appointment.find({ patientId: id }).populate('doctorId', 'name specialization').sort({ dateTime: -1 }),
  ]);
  return {
    patient, diagnoses, prescriptions, labRequests, appointments,
  };
}

module.exports = {
  escapeRegex,
  findDuplicate,
  createPatient,
  registerSelf,
  searchPatients,
  assertCanAccess,
  getPatient,
  updatePatient,
  getHistory,
  PATIENT_EDITABLE_FIELDS,
};
