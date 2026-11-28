/**
 * Validation schemas for doctor management (F-03).
 * @module validators/doctor
 */
const Joi = require('joi');
const { timeString } = require('./common');

const availabilityItem = Joi.object({
  dayOfWeek: Joi.number().integer().min(0).max(6)
    .required(),
  startTime: timeString().required(),
  endTime: timeString().required(),
  slotMinutes: Joi.number().integer().min(5).max(120)
    .default(15),
});

const profile = {
  name: Joi.string().trim().min(2).max(100),
  specialization: Joi.string().trim().min(2).max(100),
  department: Joi.string().trim().min(2).max(100),
  qualification: Joi.string().allow('').max(200),
  registrationNo: Joi.string().trim().min(3).max(30),
  consultationFee: Joi.number().min(0).max(100000),
  availability: Joi.array().items(availabilityItem),
};

/** Add a doctor and their login. */
const createDoctorSchema = Joi.object({
  ...profile,
  name: profile.name.required(),
  specialization: profile.specialization.required(),
  department: profile.department.required(),
  registrationNo: profile.registrationNo.required(),
  username: Joi.string().trim().alphanum().min(3)
    .max(30)
    .required(),
  password: Joi.string().min(6).max(100).required(),
});

/** Edit a doctor. */
const updateDoctorSchema = Joi.object({ ...profile, active: Joi.boolean() }).min(1);

module.exports = { availabilityItem, createDoctorSchema, updateDoctorSchema };
