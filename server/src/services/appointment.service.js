/**
 * Booking, rescheduling and cancelling appointments (Module B, F-05, F-06).
 * @module services/appointment
 */
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const availabilityService = require('./availability.service');
const { nextCode } = require('../utils/codes');
const { localDateTime, dayRange, hoursBetween } = require('../utils/time');
const {
  ROLES, APPOINTMENT_STATUS, MIN_RESCHEDULE_HOURS,
} = require('../utils/constants');
const {
  ConflictError, NotFoundError, ForbiddenError, InvalidStatusError, ValidationError,
} = require('../utils/errors');

/** Statuses from which an appointment can still be cancelled or moved. */
const OPEN_STATUSES = Object.freeze([APPOINTMENT_STATUS.REQUESTED, APPOINTMENT_STATUS.CONFIRMED]);

/**
 * Works out which patient a booking is for. Patients always book for themselves.
 * @param {object} input - Booking input.
 * @param {object} user - Logged-in user.
 * @returns {string} Patient ID.
 */
function resolvePatientId(input, user) {
  if (user.role === ROLES.PATIENT) {
    return user.patientId;
  }
  if (!input.patientId) {
    throw new ValidationError('Choose a patient');
  }
  return input.patientId;
}

/**
 * Throws unless the time is one of the doctor's free slots (UC-05 step 3, A1).
 * @param {string} doctorId - Doctor ID.
 * @param {string} date - "YYYY-MM-DD".
 * @param {string} time - "HH:mm".
 * @param {Date} now - Current time.
 */
async function assertSlotFree(doctorId, date, time, now) {
  const free = await availabilityService.getFreeSlots(doctorId, date, now);
  if (!free.includes(time)) {
    throw new ConflictError('This slot is no longer available. Please choose another one.', { slots: free });
  }
}

/**
 * Books an appointment and confirms it (UC-05 main flow).
 * @param {{patientId: string, doctorId: string, date: string, time: string, reason: string}}
 *   input - Validated booking.
 * @param {object} user - Logged-in user.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {Promise<object>} The confirmed appointment.
 */
async function bookAppointment(input, user, now = new Date()) {
  const patientId = resolvePatientId(input, user);
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  await assertSlotFree(input.doctorId, input.date, input.time, now);
  return Appointment.create({
    appointmentNo: await nextCode(Appointment, 'A'),
    patientId,
    doctorId: input.doctorId,
    dateTime: localDateTime(input.date, input.time),
    reason: input.reason || '',
    status: APPOINTMENT_STATUS.CONFIRMED,
    bookedBy: user.id,
  });
}

/**
 * Loads an appointment and checks the user may manage it.
 * @param {string} id - Appointment ID.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Appointment.
 */
async function getForUser(id, user) {
  const appointment = await Appointment.findById(id);
  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }
  if (user.role === ROLES.PATIENT && String(appointment.patientId) !== String(user.patientId)) {
    throw new ForbiddenError('You can only manage your own appointments');
  }
  if (user.role === ROLES.DOCTOR && String(appointment.doctorId) !== String(user.doctorId)) {
    throw new ForbiddenError('This appointment belongs to another doctor');
  }
  return appointment;
}

/**
 * Moves an appointment to a new free slot (UC-05 A2).
 * Must be done at least MIN_RESCHEDULE_HOURS before the old time.
 * @param {string} id - Appointment ID.
 * @param {{date: string, time: string}} slot - New slot.
 * @param {object} user - Logged-in user.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {Promise<object>} Updated appointment.
 */
async function rescheduleAppointment(id, { date, time }, user, now = new Date()) {
  const appointment = await getForUser(id, user);
  if (!OPEN_STATUSES.includes(appointment.status)) {
    throw new InvalidStatusError(`A ${appointment.status} appointment cannot be rescheduled`);
  }
  if (hoursBetween(now, appointment.dateTime) < MIN_RESCHEDULE_HOURS) {
    throw new ValidationError(`Appointments can only be rescheduled at least ${MIN_RESCHEDULE_HOURS} hours before the start time`);
  }
  await assertSlotFree(appointment.doctorId, date, time, now);
  appointment.dateTime = localDateTime(date, time);
  appointment.status = APPOINTMENT_STATUS.CONFIRMED;
  await appointment.save();
  return appointment;
}

/**
 * Cancels an appointment and frees its slot (UC-06).
 * @param {string} id - Appointment ID.
 * @param {string} reason - Why it is cancelled.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Cancelled appointment.
 * @throws {InvalidStatusError} Appointment is already completed, cancelled or no-show.
 */
async function cancelAppointment(id, reason, user) {
  const appointment = await getForUser(id, user);
  if (!OPEN_STATUSES.includes(appointment.status)) {
    throw new InvalidStatusError(`A ${appointment.status} appointment cannot be cancelled`);
  }
  appointment.status = APPOINTMENT_STATUS.CANCELLED;
  appointment.cancelReason = reason;
  await appointment.save();
  return appointment;
}

/**
 * Lists appointments with filters. Patients only see their own; doctors only theirs (UC-06 A2).
 * @param {object} filters - date (YYYY-MM-DD), doctorId, patientId, status.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object[]>} Appointments with patient and doctor names.
 */
async function listAppointments(filters, user) {
  const query = {};
  if (filters.date) {
    const { start, end } = dayRange(String(filters.date));
    query.dateTime = { $gte: start, $lt: end };
  }
  if (filters.status) {
    query.status = String(filters.status);
  }
  if (filters.doctorId) {
    query.doctorId = String(filters.doctorId);
  }
  if (filters.patientId) {
    query.patientId = String(filters.patientId);
  }
  if (user.role === ROLES.PATIENT) {
    query.patientId = user.patientId;
  }
  if (user.role === ROLES.DOCTOR) {
    query.doctorId = user.doctorId;
  }
  return Appointment.find(query)
    .populate('patientId', 'name patientNo phone gender dateOfBirth allergies')
    .populate('doctorId', 'name specialization department consultationFee')
    .sort({ dateTime: 1 });
}

module.exports = {
  OPEN_STATUSES,
  resolvePatientId,
  bookAppointment,
  getForUser,
  rescheduleAppointment,
  cancelAppointment,
  listAppointments,
};
