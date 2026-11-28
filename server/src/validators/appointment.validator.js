/**
 * Validation schemas for appointments (F-05, F-06, F-07).
 * @module validators/appointment
 */
const Joi = require('joi');
const { objectId, dateString, timeString } = require('./common');
const { APPOINTMENT_STATUS } = require('../utils/constants');

/** Book an appointment. Patients omit patientId; it comes from their login. */
const bookSchema = Joi.object({
  patientId: objectId(),
  doctorId: objectId().required(),
  date: dateString().required(),
  time: timeString().required(),
  reason: Joi.string().trim().max(300).allow(''),
});

/** Move an appointment to a new slot. */
const rescheduleSchema = Joi.object({
  date: dateString().required(),
  time: timeString().required(),
});

/** Cancel with a reason. */
const cancelSchema = Joi.object({
  reason: Joi.string().trim().min(3).max(300)
    .required(),
});

/** Doctor schedule status change. */
const statusSchema = Joi.object({
  status: Joi.string().valid(APPOINTMENT_STATUS.CHECKED_IN, APPOINTMENT_STATUS.NO_SHOW).required(),
});

module.exports = {
  bookSchema, rescheduleSchema, cancelSchema, statusSchema,
};
