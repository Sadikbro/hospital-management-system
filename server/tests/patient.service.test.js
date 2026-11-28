/**
 * Tests for patient registration and profile rules (F-02).
 */
jest.mock('../src/models/Patient', () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn().mockResolvedValue(11),
}));

const Patient = require('../src/models/Patient');
const svc = require('../src/services/patient.service');
const { ConflictError, ForbiddenError, NotFoundError } = require('../src/utils/errors');

const data = {
  name: 'Rahim Uddin', dateOfBirth: '1990-04-12', gender: 'Male', phone: '01711000001',
};

beforeEach(() => {
  jest.clearAllMocks();
  Patient.create.mockImplementation(async (d) => d);
});

describe('createPatient', () => {
  test('assigns the next Patient ID', async () => {
    Patient.findOne.mockResolvedValue(null);
    const p = await svc.createPatient(data);
    expect(p.patientNo).toBe('P-00012');
  });

  test('stops on a possible duplicate and returns it', async () => {
    Patient.findOne.mockResolvedValue({ _id: 'x', patientNo: 'P-00001', name: 'Rahim Uddin' });
    await expect(svc.createPatient(data)).rejects.toThrow(ConflictError);
    expect(Patient.create).not.toHaveBeenCalled();
  });

  test('saves a duplicate when forced', async () => {
    Patient.findOne.mockResolvedValue({ _id: 'x' });
    await svc.createPatient(data, { force: true });
    expect(Patient.create).toHaveBeenCalled();
  });
});

describe('access rules', () => {
  test('a patient cannot open another record', async () => {
    await expect(svc.getPatient('p2', { role: 'patient', patientId: 'p1' })).rejects.toThrow(ForbiddenError);
  });

  test('unknown patient', async () => {
    Patient.findById.mockResolvedValue(null);
    await expect(svc.getPatient('p9', { role: 'receptionist' })).rejects.toThrow(NotFoundError);
  });

  test('a patient can only change contact details', async () => {
    const record = { _id: 'p1', name: 'Rahim', save: jest.fn() };
    Patient.findById.mockResolvedValue(record);
    await svc.updatePatient('p1', { name: 'Hacked', phone: '01700000000' }, { role: 'patient', patientId: 'p1' });
    expect(record.name).toBe('Rahim');
    expect(record.phone).toBe('01700000000');
  });
});

test('escapeRegex makes user text safe for a search', () => {
  expect(svc.escapeRegex('a.b*(c)')).toBe('a\\.b\\*\\(c\\)');
});
