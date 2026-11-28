/**
 * Validation schemas for lab requests and results (F-10, F-11).
 * @module validators/lab
 */
const Joi = require('joi');
const { objectId } = require('./common');
const { URGENCY, LAB_STATUS } = require('../utils/constants');

/** Request one or more tests. */
const labRequestSchema = Joi.object({
  patientId: objectId().required(),
  diagnosisId: objectId().allow(null),
  testIds: Joi.array().items(objectId()).min(1).unique()
    .required()
    .messages({ 'array.min': 'Choose at least one test' }),
  reason: Joi.string().trim().min(3).max(300)
    .required(),
  urgency: Joi.string().valid(...Object.values(URGENCY)).default(URGENCY.ROUTINE),
});

/** Move a request along its workflow. */
const labStatusSchema = Joi.object({
  status: Joi.string().valid(LAB_STATUS.SAMPLE_COLLECTED, LAB_STATUS.IN_PROGRESS).required(),
});

/** Enter or correct a result. */
const labResultSchema = Joi.object({
  resultValue: Joi.string().trim().min(1).max(100)
    .required(),
  unit: Joi.string().allow('').max(30),
  remarks: Joi.string().allow('').max(500),
});

/** Reject a sample. */
const rejectSchema = Joi.object({
  reason: Joi.string().trim().min(3).max(300)
    .required(),
});

module.exports = {
  labRequestSchema, labStatusSchema, labResultSchema, rejectSchema,
};
