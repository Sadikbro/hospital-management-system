/**
 * Tests for booking, rescheduling and cancelling (F-05, F-06).
 */
jest.mock('../src/models/Appointment', () => ({
  create: jest.fn(), findById: jest.fn(), countDocuments: jest.fn().mockResolvedValue(0),
}));
jest.mock('../src/models/Patient', () => ({ findById: jest.fn() }));
jest.mock('../src/services/availability.service', () => ({ getFreeSlots: jest.fn() }));

const Appointment = require('../src/models/Appointment');
const Patient = require('../src/models/Patient');
const availability = require('../src/services/availability.service');
const svc = require('../src/services/appointment.service');
const { localDateTime } = require('../src/utils/time');
const {
  ConflictError, ForbiddenError, InvalidStatusError, ValidationError, NotFoundError,
} = require('../src/utils/errors');

const reception = { id: 'r1', role: 'receptionist' };
const patientUser = { id: 'u9', role: 'patient', patientId: 'p1' };
const NOW = new Date('2026-12-01T03:00:00Z'); // 09:00 in Dhaka

beforeEach(() => {
  jest.clearAllMocks();
  Patient.findById.mockResolvedValue({ _id: 'p1' });
  availability.getFreeSlots.mockResolvedValue(['10:00', '10:15']);
  Appointment.create.mockImplementation(async (d) => d);
});

describe('bookAppointment', () => {
  const input = {
    patientId: 'p1', doctorId: 'd1', date: '2026-12-01', time: '10:00', reason: 'Fever',
  };

  test('books a free slot as CONFIRMED with an appointment number', async () => {
    const appt = await svc.bookAppointment(input, reception, NOW);
    expect(appt.status).toBe('CONFIRMED');
    expect(appt.appointmentNo).toBe('A-00001');
  });

  test('a patient always books for themselves', async () => {
    const appt = await svc.bookAppointment({ ...input, patientId: 'someone-else' }, patientUser, NOW);
    expect(appt.patientId).toBe('p1');
  });

  test('refuses a slot that is taken', async () => {
    await expect(svc.bookAppointment({ ...input, time: '11:00' }, reception, NOW)).rejects.toThrow(ConflictError);
  });

  test('receptionist must choose a patient', async () => {
    const { patientId, ...rest } = input;
    await expect(svc.bookAppointment(rest, reception, NOW)).rejects.toThrow(ValidationError);
  });

  test('unknown patient', async () => {
    Patient.findById.mockResolvedValue(null);
    await expect(svc.bookAppointment(input, reception, NOW)).rejects.toThrow(NotFoundError);
  });
});

describe('rescheduleAppointment', () => {
  const at = (time) => ({
    _id: 'a1', patientId: 'p1', doctorId: 'd1', status: 'CONFIRMED', dateTime: localDateTime('2026-12-01', time), save: jest.fn(),
  });

  // Boundary: exactly 2 hours before is allowed, 1h59 is not
  test('allows a reschedule exactly 2 hours before', async () => {
    const appt = at('11:00');
    Appointment.findById.mockResolvedValue(appt);
    await svc.rescheduleAppointment('a1', { date: '2026-12-01', time: '10:15' }, reception, NOW);
    expect(appt.dateTime).toEqual(localDateTime('2026-12-01', '10:15'));
  });

  test('refuses a reschedule less than 2 hours before', async () => {
    Appointment.findById.mockResolvedValue(at('10:59'));
    await expect(svc.rescheduleAppointment('a1', { date: '2026-12-01', time: '10:15' }, reception, NOW))
      .rejects.toThrow(ValidationError);
  });

  test('refuses another patient\'s appointment', async () => {
    Appointment.findById.mockResolvedValue({ ...at('15:00'), patientId: 'p2' });
    await expect(svc.rescheduleAppointment('a1', { date: '2026-12-01', time: '10:15' }, patientUser, NOW))
      .rejects.toThrow(ForbiddenError);
  });
});

describe('cancelAppointment', () => {
  test('cancels a confirmed appointment with a reason', async () => {
    const appt = { status: 'CONFIRMED', patientId: 'p1', save: jest.fn() };
    Appointment.findById.mockResolvedValue(appt);
    await svc.cancelAppointment('a1', 'Feeling better', patientUser);
    expect(appt.status).toBe('CANCELLED');
    expect(appt.cancelReason).toBe('Feeling better');
  });

  test.each(['COMPLETED', 'CANCELLED', 'NO_SHOW', 'CHECKED_IN'])('cannot cancel a %s appointment', async (status) => {
    Appointment.findById.mockResolvedValue({ status, patientId: 'p1', save: jest.fn() });
    await expect(svc.cancelAppointment('a1', 'x', reception)).rejects.toThrow(InvalidStatusError);
  });
});
