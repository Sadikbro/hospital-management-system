/**
 * Doctor's appointment schedule and visit status changes (Module C, F-07).
 * @module services/schedule
 */
const appointmentService = require('./appointment.service');
const auditService = require('./audit.service');
const { APPOINTMENT_STATUS } = require('../utils/constants');
const { InvalidStatusError } = require('../utils/errors');

const S = APPOINTMENT_STATUS;

/**
 * Allowed status changes, from the appointment state diagram (SDS 2.3).
 * @type {Object<string, string[]>}
 */
const TRANSITIONS = Object.freeze({
  [S.REQUESTED]: [S.CONFIRMED, S.CANCELLED],
  [S.CONFIRMED]: [S.CHECKED_IN, S.CANCELLED, S.NO_SHOW],
  [S.CHECKED_IN]: [S.COMPLETED, S.NO_SHOW],
  [S.COMPLETED]: [],
  [S.CANCELLED]: [],
  [S.NO_SHOW]: [],
});

/**
 * Checks a status change against the state diagram and applies it.
 * @param {object} appointment - Appointment (document or plain object).
 * @param {string} newStatus - Target status.
 * @returns {object} The same appointment with the new status.
 * @throws {InvalidStatusError} The change is not allowed (UC-07 A3).
 */
function changeAppointmentStatus(appointment, newStatus) {
  const allowed = TRANSITIONS[appointment.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new InvalidStatusError(`Cannot change appointment from ${appointment.status} to ${newStatus}`);
  }
  const target = appointment;
  target.status = newStatus;
  return target;
}

/**
 * Doctor marks a patient Checked-in or No-show, and the change is audited.
 * @param {string} id - Appointment ID.
 * @param {string} status - CHECKED_IN or NO_SHOW.
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<object>} Updated appointment.
 */
async function updateVisitStatus(id, status, user) {
  const appointment = await appointmentService.getForUser(id, user);
  const oldStatus = appointment.status;
  changeAppointmentStatus(appointment, status);
  await appointment.save();
  await auditService.log('Appointment', appointment._id, 'STATUS_CHANGE', user.id, { status: oldStatus }, { status });
  return appointment;
}

/**
 * The logged-in doctor's schedule for a date or date range, optional status filter.
 * @param {object} filters - date, status.
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<object[]>} Appointments ordered by start time.
 */
function getSchedule(filters, user) {
  return appointmentService.listAppointments(filters, user);
}

module.exports = {
  TRANSITIONS, changeAppointmentStatus, updateVisitStatus, getSchedule,
};
