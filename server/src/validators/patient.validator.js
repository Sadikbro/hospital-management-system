/**
 * Validation schemas for patient records (F-02).
 * @module validators/patient
 */
const Joi = require('joi');
const { phone } = require('./common');

const patientFields = {
  name: Joi.string().trim().min(2).max(100)
    .required(),
  dateOfBirth: Joi.date().iso().max('now').required()
    .messages({ 'date.max': 'Date of birth cannot be in the future' }),
  gender: Joi.string().valid('Male', 'Female', 'Other').required(),
  phone: phone().required(),
  email: Joi.string().email({ tlds: false }).allow(''),
  address: Joi.string().max(300).allow(''),
  bloodGroup: Joi.string().valid('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''),
  allergies: Joi.array().items(Joi.string().trim().min(1)).default([]),
  emergencyContact: Joi.object({
    name: Joi.string().allow(''),
    phone: Joi.alternatives().try(phone(), Joi.string().valid('')),
  }),
  force: Joi.boolean().default(false),
};

/** Create a patient. */
const createPatientSchema = Joi.object(patientFields);

/** Update a patient: every field optional. Patients may only change contact details. */
const updatePatientSchema = Joi.object({
  name: patientFields.name.optional(),
  dateOfBirth: patientFields.dateOfBirth.optional(),
  gender: patientFields.gender.optional(),
  phone: phone(),
  email: patientFields.email,
  address: patientFields.address,
  bloodGroup: patientFields.bloodGroup,
  allergies: Joi.array().items(Joi.string().trim().min(1)),
  emergencyContact: patientFields.emergencyContact,
}).min(1);

module.exports = { patientFields, createPatientSchema, updatePatientSchema };
