/**
 * Validation schemas for diagnoses (F-08). Vital sign ranges follow FR-08.
 * @module validators/diagnosis
 */
const Joi = require('joi');
const { objectId } = require('./common');

const vitalsSchema = Joi.object({
  temperatureC: Joi.number().min(30).max(45),
  bloodPressure: Joi.string().pattern(/^\d{2,3}\/\d{2,3}$/).allow('')
    .messages({ 'string.pattern.base': 'Blood pressure must look like 120/80' }),
  pulseBpm: Joi.number().integer().min(20).max(250),
  weightKg: Joi.number().min(0.5).max(400),
  heightCm: Joi.number().min(30).max(260),
});

/** Record a diagnosis. */
const diagnosisSchema = Joi.object({
  patientId: objectId().required(),
  appointmentId: objectId().required(),
  chiefComplaint: Joi.string().trim().min(1).max(500)
    .required(),
  symptoms: Joi.string().allow('').max(1000),
  findings: Joi.string().allow('').max(1000),
  diagnosisText: Joi.string().trim().min(1).max(1000)
    .required(),
  icd10Code: Joi.string().allow('').pattern(/^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$/)
    .messages({ 'string.pattern.base': 'ICD-10 code must look like J02.9' }),
  followUpDate: Joi.date().iso().allow(null),
  vitals: vitalsSchema,
});

/** Edit or amend a diagnosis. */
const updateDiagnosisSchema = Joi.object({
  chiefComplaint: Joi.string().trim().min(1).max(500),
  symptoms: Joi.string().allow('').max(1000),
  findings: Joi.string().allow('').max(1000),
  diagnosisText: Joi.string().trim().min(1).max(1000),
  icd10Code: diagnosisSchema.extract('icd10Code'),
  followUpDate: Joi.date().iso().allow(null),
  vitals: vitalsSchema,
  reason: Joi.string().trim().max(300),
}).min(1);

module.exports = { vitalsSchema, diagnosisSchema, updateDiagnosisSchema };
