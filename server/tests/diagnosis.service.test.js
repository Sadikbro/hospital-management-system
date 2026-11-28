/**
 * Unit tests for diagnosis.service (Module C, TC-01, TC-02, TC-03, TC-07, TC-08).
 * Mongoose models are mocked so no database is needed.
 */
jest.mock('../src/models/Diagnosis', () => ({ create: jest.fn(), findById: jest.fn() }));
jest.mock('../src/models/Patient', () => ({ findById: jest.fn() }));
jest.mock('../src/models/Appointment', () => ({ findById: jest.fn() }));
jest.mock('../src/services/audit.service', () => ({ log: jest.fn() }));

const Diagnosis = require('../src/models/Diagnosis');
const Patient = require('../src/models/Patient');
const Appointment = require('../src/models/Appointment');
const auditService = require('../src/services/audit.service');
const { recordDiagnosis, isEditable, updateDiagnosis } = require('../src/services/diagnosis.service');
const {
  NotFoundError, ForbiddenError, InvalidStatusError, ValidationError,
} = require('../src/utils/errors');

const doctor = { id: 'user1', role: 'doctor', doctorId: 'doc1' };
const validInput = () => ({
  patientId: 'pat1',
  appointmentId: 'app1',
  chiefComplaint: 'Sore throat for 3 days',
  diagnosisText: 'Acute pharyngitis',
  vitals: { temperatureC: 38.2 },
});

describe('recordDiagnosis', () => {
  let appointment;

  beforeEach(() => {
    jest.clearAllMocks();
    appointment = {
      _id: 'app1', doctorId: 'doc1', patientId: 'pat1', status: 'CHECKED_IN', save: jest.fn(),
    };
    Patient.findById.mockResolvedValue({ _id: 'pat1' });
    Appointment.findById.mockResolvedValue(appointment);
    Diagnosis.create.mockImplementation(async (data) => ({ _id: 'dia1', ...data }));
  });

  // TC-01 normal
  test('saves the diagnosis, completes the appointment and writes an audit entry', async () => {
    const result = await recordDiagnosis(validInput(), doctor);

    expect(result.diagnosisText).toBe('Acute pharyngitis');
    expect(result.doctorId).toBe('doc1');
    expect(appointment.status).toBe('COMPLETED');
    expect(appointment.save).toHaveBeenCalled();
    expect(auditService.log).toHaveBeenCalledWith('Diagnosis', 'dia1', 'CREATE', 'user1', null, expect.any(Object));
  });

  // TC-07 exceptional
  test('throws NotFoundError for an unknown patient and saves nothing', async () => {
    Patient.findById.mockResolvedValue(null);

    await expect(recordDiagnosis(validInput(), doctor)).rejects.toThrow(NotFoundError);
    expect(Diagnosis.create).not.toHaveBeenCalled();
  });

  test('throws NotFoundError for an unknown appointment', async () => {
    Appointment.findById.mockResolvedValue(null);
    await expect(recordDiagnosis(validInput(), doctor)).rejects.toThrow(NotFoundError);
  });

  // TC-08 exceptional (authorization)
  test('throws ForbiddenError when another doctor tries to record it', async () => {
    await expect(recordDiagnosis(validInput(), { ...doctor, doctorId: 'doc2' }))
      .rejects.toThrow(ForbiddenError);
    expect(Diagnosis.create).not.toHaveBeenCalled();
  });

  test('rejects a patient that does not match the appointment', async () => {
    await expect(recordDiagnosis({ ...validInput(), patientId: 'pat9' }, doctor))
      .rejects.toThrow(ValidationError);
  });

  test('rejects a diagnosis when the patient is not checked in', async () => {
    appointment.status = 'CONFIRMED';
    await expect(recordDiagnosis(validInput(), doctor)).rejects.toThrow(InvalidStatusError);
  });
});

// TC-02 and TC-03 boundary of the 24-hour edit window
describe('isEditable', () => {
  const created = new Date('2026-11-01T09:00:00Z');

  test('is true just under 24 hours', () => {
    expect(isEditable({ createdAt: created }, new Date('2026-11-02T08:59:00Z'))).toBe(true);
  });

  test('is false at exactly 24 hours', () => {
    expect(isEditable({ createdAt: created }, new Date('2026-11-02T09:00:00Z'))).toBe(false);
  });

  test('is true right after creation', () => {
    expect(isEditable({ createdAt: created }, created)).toBe(true);
  });
});

describe('updateDiagnosis', () => {
  const created = new Date('2026-11-01T09:00:00Z');
  let diagnosis;

  beforeEach(() => {
    jest.clearAllMocks();
    diagnosis = {
      _id: 'dia1',
      doctorId: 'doc1',
      createdAt: created,
      diagnosisText: 'Old',
      amendments: [],
      save: jest.fn(),
      toObject() { return { diagnosisText: this.diagnosisText }; },
    };
    Diagnosis.findById.mockResolvedValue(diagnosis);
  });

  test('edits directly within 24 hours', async () => {
    const result = await updateDiagnosis('dia1', { diagnosisText: 'New' }, doctor, new Date('2026-11-01T10:00:00Z'));
    expect(result.amended).toBe(false);
    expect(diagnosis.diagnosisText).toBe('New');
  });

  test('adds an amendment after 24 hours and keeps the original', async () => {
    const result = await updateDiagnosis('dia1', { diagnosisText: 'New', reason: 'Lab result' }, doctor, new Date('2026-11-03T10:00:00Z'));
    expect(result.amended).toBe(true);
    expect(diagnosis.diagnosisText).toBe('Old');
    expect(diagnosis.amendments).toHaveLength(1);
  });

  test('requires a reason for an amendment', async () => {
    await expect(updateDiagnosis('dia1', { diagnosisText: 'New' }, doctor, new Date('2026-11-03T10:00:00Z')))
      .rejects.toThrow(ValidationError);
  });
});
