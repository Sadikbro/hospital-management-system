/**
 * Recording and amending diagnoses (Module C, F-08).
 * @module services/diagnosis
 */
const Diagnosis = require('../models/Diagnosis');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const auditService = require('./audit.service');
const { changeAppointmentStatus } = require('./schedule.service');
const { APPOINTMENT_STATUS, MAX_EDIT_HOURS } = require('../utils/constants');
const { hoursBetween } = require('../utils/time');
const {
  NotFoundError, ForbiddenError, InvalidStatusError, ValidationError,
} = require('../utils/errors');

/**
 * True while a diagnosis can still be edited directly (under 24 hours old).
 * @param {{createdAt: Date}} diagnosis - Diagnosis.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {boolean} Whether it is still editable.
 */
function isEditable(diagnosis, now = new Date()) {
  return hoursBetween(diagnosis.createdAt, now) < MAX_EDIT_HOURS;
}

/**
 * Saves a diagnosis, writes an audit entry and completes the appointment (UC-08).
 * @param {object} input - Validated diagnosis (see diagnosis.validator).
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<object>} Saved diagnosis.
 * @throws {NotFoundError} Unknown patient or appointment.
 * @throws {ForbiddenError} The doctor is not the appointment's doctor.
 * @throws {InvalidStatusError} The patient is not checked in.
 */
async function recordDiagnosis(input, user) {
  const patient = await Patient.findById(input.patientId);
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  const appointment = await Appointment.findById(input.appointmentId);
  if (!appointment) {
    throw new NotFoundError('Appointment not found');
  }
  if (String(appointment.doctorId) !== String(user.doctorId)) {
    throw new ForbiddenError('Only the appointment\'s doctor can record the diagnosis');
  }
  if (String(appointment.patientId) !== String(input.patientId)) {
    throw new ValidationError('The appointment belongs to another patient');
  }
  if (appointment.status !== APPOINTMENT_STATUS.CHECKED_IN) {
    throw new InvalidStatusError('Check the patient in before recording a diagnosis');
  }
  const diagnosis = await Diagnosis.create({ ...input, doctorId: user.doctorId });
  changeAppointmentStatus(appointment, APPOINTMENT_STATUS.COMPLETED);
  await appointment.save();
  await auditService.log('Diagnosis', diagnosis._id, 'CREATE', user.id, null, input);
  return diagnosis;
}

/**
 * Edits a diagnosis within 24 hours, otherwise stores an amendment (UC-08 A3).
 * @param {string} id - Diagnosis ID.
 * @param {object} changes - Validated changes; `reason` is needed for an amendment.
 * @param {object} user - Logged-in doctor.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {Promise<{diagnosis: object, amended: boolean}>} Result.
 */
async function updateDiagnosis(id, changes, user, now = new Date()) {
  const diagnosis = await Diagnosis.findById(id);
  if (!diagnosis) {
    throw new NotFoundError('Diagnosis not found');
  }
  if (String(diagnosis.doctorId) !== String(user.doctorId)) {
    throw new ForbiddenError('Only the doctor who recorded it can change it');
  }
  const { reason, ...fields } = changes;
  if (isEditable(diagnosis, now)) {
    const old = diagnosis.toObject();
    Object.assign(diagnosis, fields);
    await diagnosis.save();
    await auditService.log('Diagnosis', id, 'UPDATE', user.id, old, fields);
    return { diagnosis, amended: false };
  }
  if (!reason) {
    throw new ValidationError('This diagnosis is older than 24 hours. Enter a reason to add an amendment.');
  }
  diagnosis.amendments.push({
    changes: fields, reason, amendedBy: user.id, amendedAt: now,
  });
  await diagnosis.save();
  await auditService.log('Diagnosis', id, 'AMEND', user.id, null, { ...fields, reason });
  return { diagnosis, amended: true };
}

/**
 * Gets one diagnosis.
 * @param {string} id - Diagnosis ID.
 * @returns {Promise<object>} Diagnosis with patient and doctor.
 */
async function getDiagnosis(id) {
  const diagnosis = await Diagnosis.findById(id)
    .populate('patientId', 'name patientNo allergies')
    .populate('doctorId', 'name specialization');
  if (!diagnosis) {
    throw new NotFoundError('Diagnosis not found');
  }
  return diagnosis;
}

/**
 * Finds the diagnosis recorded for an appointment, if any.
 * @param {string} appointmentId - Appointment ID.
 * @returns {Promise<object|null>} Diagnosis or null.
 */
function findByAppointment(appointmentId) {
  return Diagnosis.findOne({ appointmentId });
}

module.exports = {
  isEditable, recordDiagnosis, updateDiagnosis, getDiagnosis, findByAppointment,
};
