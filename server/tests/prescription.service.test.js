/**
 * Tests for prescription.service (F-09, TC-09, TC-10, TC-11).
 */
jest.mock('../src/models/Prescription', () => ({ create: jest.fn(), findById: jest.fn() }));
jest.mock('../src/models/Diagnosis', () => ({ findById: jest.fn() }));
jest.mock('../src/models/Patient', () => ({ findById: jest.fn() }));
jest.mock('../src/models/Medicine', () => ({ find: jest.fn() }));
jest.mock('../src/services/audit.service', () => ({ log: jest.fn() }));

const Prescription = require('../src/models/Prescription');
const Diagnosis = require('../src/models/Diagnosis');
const Patient = require('../src/models/Patient');
const {
  findAllergyMatches, createPrescription, cancelPrescription,
} = require('../src/services/prescription.service');
const {
  ValidationError, ConflictError, ForbiddenError, NotFoundError, InvalidStatusError,
} = require('../src/utils/errors');

const doctor = { id: 'u1', role: 'doctor', doctorId: 'doc1' };
const line = (medicineName) => ({
  medicineName, dose: '1 tablet', frequency: '3 times daily', durationDays: 5,
});

describe('findAllergyMatches', () => {
  test('finds a case-insensitive match', () => {
    expect(findAllergyMatches([line('penicillin V')], ['Penicillin'])).toHaveLength(1);
  });

  test('returns nothing without allergies', () => {
    expect(findAllergyMatches([line('Paracetamol')], [])).toEqual([]);
  });

  test('ignores blank allergy entries', () => {
    expect(findAllergyMatches([line('Paracetamol')], ['  '])).toEqual([]);
  });
});

describe('createPrescription', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Diagnosis.findById.mockResolvedValue({ _id: 'd1', doctorId: 'doc1', patientId: 'p1' });
    Patient.findById.mockResolvedValue({ _id: 'p1', allergies: ['Penicillin'] });
    Prescription.create.mockImplementation(async (data) => ({ _id: 'rx1', ...data }));
  });

  // TC-09 normal
  test('saves a prescription with two lines', async () => {
    const { prescription, warnings } = await createPrescription({ diagnosisId: 'd1', items: [line('Paracetamol'), line('Cetirizine')] }, doctor);
    expect(prescription.items).toHaveLength(2);
    expect(prescription.patientId).toBe('p1');
    expect(warnings).toEqual([]);
  });

  // TC-10 invalid
  test('rejects an empty medicine list', async () => {
    await expect(createPrescription({ diagnosisId: 'd1', items: [] }, doctor)).rejects.toThrow(ValidationError);
    expect(Prescription.create).not.toHaveBeenCalled();
  });

  // TC-11 allergy
  test('blocks an allergy match without an override reason', async () => {
    await expect(createPrescription({ diagnosisId: 'd1', items: [line('Phenoxymethylpenicillin')] }, doctor))
      .rejects.toThrow(ConflictError);
  });

  test('saves with an override reason and returns the warning', async () => {
    const { warnings } = await createPrescription({ diagnosisId: 'd1', items: [line('Phenoxymethylpenicillin')], allergyOverrideReason: 'Tolerated before under supervision' }, doctor);
    expect(warnings).toHaveLength(1);
    expect(Prescription.create).toHaveBeenCalled();
  });

  test('throws NotFoundError for an unknown diagnosis', async () => {
    Diagnosis.findById.mockResolvedValue(null);
    await expect(createPrescription({ diagnosisId: 'x', items: [line('Paracetamol')] }, doctor)).rejects.toThrow(NotFoundError);
  });

  test('throws ForbiddenError for another doctor', async () => {
    await expect(createPrescription({ diagnosisId: 'd1', items: [line('Paracetamol')] }, { ...doctor, doctorId: 'doc2' }))
      .rejects.toThrow(ForbiddenError);
  });
});

describe('cancelPrescription', () => {
  test('cancels an active prescription', async () => {
    const rx = {
      _id: 'rx1', doctorId: 'doc1', status: 'ACTIVE', save: jest.fn(),
    };
    Prescription.findById.mockResolvedValue(rx);
    await cancelPrescription('rx1', 'Wrong dose', doctor);
    expect(rx.status).toBe('CANCELLED');
    expect(rx.cancelReason).toBe('Wrong dose');
  });

  test('refuses to cancel twice', async () => {
    Prescription.findById.mockResolvedValue({ doctorId: 'doc1', status: 'CANCELLED', save: jest.fn() });
    await expect(cancelPrescription('rx1', 'again', doctor)).rejects.toThrow(InvalidStatusError);
  });
});
