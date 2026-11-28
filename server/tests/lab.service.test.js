/**
 * Tests for lab.service (F-10, F-11).
 */
jest.mock('../src/models/LabTest', () => ({ find: jest.fn() }));
jest.mock('../src/models/LabTestRequest', () => ({ findById: jest.fn(), insertMany: jest.fn(), find: jest.fn() }));
jest.mock('../src/models/Patient', () => ({ findById: jest.fn() }));
jest.mock('../src/services/audit.service', () => ({ log: jest.fn() }));

const LabTest = require('../src/models/LabTest');
const LabTestRequest = require('../src/models/LabTestRequest');
const Patient = require('../src/models/Patient');
const lab = require('../src/services/lab.service');
const {
  InvalidStatusError, ValidationError, NotFoundError, ForbiddenError,
} = require('../src/utils/errors');

const tech = { id: 'tech1', role: 'labtech' };
const doctor = { id: 'u1', role: 'doctor', doctorId: 'doc1' };
const range = { min: 12, max: 17.5 };

/**
 * Makes a fake request whose findById().populate() chain resolves to it.
 * @param {object} fields - Request fields.
 * @returns {object} Fake request.
 */
function mockRequest(fields) {
  const request = {
    _id: 'r1', doctorId: 'doc1', testId: { unit: 'g/dL', referenceRange: range }, result: null, save: jest.fn(), ...fields,
  };
  LabTestRequest.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(request) });
  return request;
}

beforeEach(() => jest.clearAllMocks());

describe('isAbnormal', () => {
  test.each([
    ['14', false], ['12', false], ['17.5', false], ['11.9', true], ['17.6', true],
  ])('value %p abnormal = %p', (value, expected) => {
    expect(lab.isAbnormal(value, range)).toBe(expected);
  });

  test('never flags text results or tests without a range', () => {
    expect(lab.isAbnormal('Normal', range)).toBe(false);
    expect(lab.isAbnormal('5', { min: null, max: null })).toBe(false);
    expect(lab.isAbnormal('', range)).toBe(false);
  });
});

describe('requestTests', () => {
  test('creates one request per test', async () => {
    Patient.findById.mockResolvedValue({ _id: 'p1' });
    LabTest.find.mockResolvedValue([{ _id: 't1' }, { _id: 't2' }]);
    LabTestRequest.insertMany.mockImplementation(async (rows) => rows.map((r, i) => ({ _id: `r${i}`, ...r })));
    const result = await lab.requestTests({
      patientId: 'p1', testIds: ['t1', 't2'], reason: 'Check', urgency: 'URGENT',
    }, doctor);
    expect(result).toHaveLength(2);
    expect(result[0].status).toBe('REQUESTED');
  });

  test('rejects a test that is not in the catalogue', async () => {
    Patient.findById.mockResolvedValue({ _id: 'p1' });
    LabTest.find.mockResolvedValue([{ _id: 't1' }]);
    await expect(lab.requestTests({ patientId: 'p1', testIds: ['t1', 'zz'], reason: 'x' }, doctor))
      .rejects.toThrow(ValidationError);
  });

  test('throws NotFoundError for an unknown patient', async () => {
    Patient.findById.mockResolvedValue(null);
    await expect(lab.requestTests({ patientId: 'p9', testIds: ['t1'], reason: 'x' }, doctor))
      .rejects.toThrow(NotFoundError);
  });
});

describe('workflow', () => {
  test('moves REQUESTED -> SAMPLE_COLLECTED', async () => {
    const request = mockRequest({ status: 'REQUESTED' });
    await lab.updateStatus('r1', 'SAMPLE_COLLECTED', tech);
    expect(request.status).toBe('SAMPLE_COLLECTED');
  });

  test('cannot skip from REQUESTED to IN_PROGRESS', async () => {
    mockRequest({ status: 'REQUESTED' });
    await expect(lab.updateStatus('r1', 'IN_PROGRESS', tech)).rejects.toThrow(InvalidStatusError);
  });

  test('enters a result and flags it abnormal', async () => {
    const request = mockRequest({ status: 'IN_PROGRESS' });
    await lab.enterResult('r1', { resultValue: '10.4' }, tech);
    expect(request.result.isAbnormal).toBe(true);
    expect(request.result.unit).toBe('g/dL');
  });

  test('refuses a result before the test is in progress', async () => {
    mockRequest({ status: 'SAMPLE_COLLECTED' });
    await expect(lab.enterResult('r1', { resultValue: '13' }, tech)).rejects.toThrow(InvalidStatusError);
  });

  test('verifies a result and completes the test', async () => {
    const request = mockRequest({ status: 'IN_PROGRESS', result: { resultValue: '13' } });
    const now = new Date('2026-11-28T10:00:00Z');
    await lab.verifyResult('r1', tech, now);
    expect(request.status).toBe('COMPLETED');
    expect(request.result.verifiedAt).toBe(now);
  });

  test('cannot verify without a result', async () => {
    mockRequest({ status: 'IN_PROGRESS' });
    await expect(lab.verifyResult('r1', tech)).rejects.toThrow(ValidationError);
  });

  test('rejecting a sample sends the request back with a reason', async () => {
    const request = mockRequest({ status: 'SAMPLE_COLLECTED' });
    await lab.rejectSample('r1', 'Haemolysed sample', tech);
    expect(request.status).toBe('REQUESTED');
    expect(request.rejectReason).toBe('Haemolysed sample');
  });

  test('doctor can cancel only before sample collection', async () => {
    mockRequest({ status: 'SAMPLE_COLLECTED' });
    await expect(lab.cancelRequest('r1', doctor)).rejects.toThrow(InvalidStatusError);
  });

  test('another doctor cannot cancel', async () => {
    mockRequest({ status: 'REQUESTED' });
    await expect(lab.cancelRequest('r1', { ...doctor, doctorId: 'doc2' })).rejects.toThrow(ForbiddenError);
  });
});
