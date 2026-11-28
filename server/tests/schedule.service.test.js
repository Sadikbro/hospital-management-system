/**
 * Tests for the appointment state machine and doctor status updates (F-07, TC-12).
 */
jest.mock('../src/services/appointment.service', () => ({ getForUser: jest.fn(), listAppointments: jest.fn() }));
jest.mock('../src/services/audit.service', () => ({ log: jest.fn() }));

const appointmentService = require('../src/services/appointment.service');
const auditService = require('../src/services/audit.service');
const { changeAppointmentStatus, updateVisitStatus } = require('../src/services/schedule.service');
const { InvalidStatusError } = require('../src/utils/errors');

describe('changeAppointmentStatus', () => {
  test.each([
    ['CONFIRMED', 'CHECKED_IN'],
    ['CONFIRMED', 'NO_SHOW'],
    ['CHECKED_IN', 'COMPLETED'],
    ['REQUESTED', 'CONFIRMED'],
  ])('allows %s -> %s', (from, to) => {
    expect(changeAppointmentStatus({ status: from }, to).status).toBe(to);
  });

  // TC-12 invalid
  test.each([
    ['CANCELLED', 'CHECKED_IN'],
    ['COMPLETED', 'CANCELLED'],
    ['NO_SHOW', 'CHECKED_IN'],
    ['REQUESTED', 'COMPLETED'],
  ])('rejects %s -> %s', (from, to) => {
    expect(() => changeAppointmentStatus({ status: from }, to)).toThrow(InvalidStatusError);
  });

  test('rejects an unknown current status', () => {
    expect(() => changeAppointmentStatus({ status: 'LOST' }, 'CONFIRMED')).toThrow(InvalidStatusError);
  });
});

describe('updateVisitStatus', () => {
  test('checks the patient in and writes an audit entry', async () => {
    const appointment = { _id: 'a1', status: 'CONFIRMED', save: jest.fn() };
    appointmentService.getForUser.mockResolvedValue(appointment);

    await updateVisitStatus('a1', 'CHECKED_IN', { id: 'u1', role: 'doctor' });

    expect(appointment.status).toBe('CHECKED_IN');
    expect(appointment.save).toHaveBeenCalled();
    expect(auditService.log).toHaveBeenCalledWith('Appointment', 'a1', 'STATUS_CHANGE', 'u1', { status: 'CONFIRMED' }, { status: 'CHECKED_IN' });
  });

  test('does not save when the change is invalid', async () => {
    const appointment = { _id: 'a1', status: 'CANCELLED', save: jest.fn() };
    appointmentService.getForUser.mockResolvedValue(appointment);

    await expect(updateVisitStatus('a1', 'CHECKED_IN', { id: 'u1' })).rejects.toThrow(InvalidStatusError);
    expect(appointment.save).not.toHaveBeenCalled();
  });
});
