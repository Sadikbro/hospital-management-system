/**
 * Validation schemas for prescriptions (F-09).
 * @module validators/prescription
 */
const Joi = require('joi');
const { objectId } = require('./common');

const itemSchema = Joi.object({
  medicineName: Joi.string().trim().min(2).max(100)
    .required(),
  strength: Joi.string().allow('').max(30),
  form: Joi.string().allow('').max(30),
  dose: Joi.string().trim().min(1).max(30)
    .required(),
  frequency: Joi.string().trim().min(1).max(30)
    .required(),
  durationDays: Joi.number().integer().min(1).max(365)
    .required(),
  instructions: Joi.string().allow('').max(200),
});

/** Create a prescription. */
const prescriptionSchema = Joi.object({
  diagnosisId: objectId().required(),
  items: Joi.array().items(itemSchema).min(1).required()
    .messages({ 'array.min': 'Add at least one medicine' }),
  advice: Joi.string().allow('').max(500),
  reviewDate: Joi.date().iso().allow(null),
  allergyOverrideReason: Joi.string().trim().allow('').max(300),
});

/** Cancel a prescription. */
const cancelPrescriptionSchema = Joi.object({
  reason: Joi.string().trim().min(3).max(300)
    .required(),
});

module.exports = { itemSchema, prescriptionSchema, cancelPrescriptionSchema };
