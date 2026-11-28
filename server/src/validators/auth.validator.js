/**
 * Validation schemas for login and self-registration (F-01, F-02).
 * @module validators/auth
 */
const Joi = require('joi');
const { patientFields } = require('./patient.validator');

/** Login form. */
const loginSchema = Joi.object({
  username: Joi.string().trim().min(3).max(50)
    .required(),
  password: Joi.string().min(6).max(100).required(),
});

/** Patient self-registration: patient details plus a login. */
const registerSchema = Joi.object({
  ...patientFields,
  username: Joi.string().trim().alphanum().min(3)
    .max(30)
    .required(),
  password: Joi.string().min(6).max(100).required(),
});

module.exports = { loginSchema, registerSchema };
