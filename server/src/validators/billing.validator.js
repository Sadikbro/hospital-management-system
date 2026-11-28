/**
 * Validation schemas for bills and payments (F-12).
 * @module validators/billing
 */
const Joi = require('joi');
const { objectId } = require('./common');
const { PAYMENT_METHODS } = require('../utils/constants');

/** Generate a bill for a patient's unbilled services. */
const generateBillSchema = Joi.object({
  patientId: objectId().required(),
  discount: Joi.number().min(0).default(0),
  extraItems: Joi.array().items(Joi.object({
    description: Joi.string().trim().min(2).max(100)
      .required(),
    amount: Joi.number().min(0).required(),
  })).default([]),
});

/** Record a payment. */
const paymentSchema = Joi.object({
  amount: Joi.number().greater(0).precision(2).required()
    .messages({ 'number.greater': 'Amount must be more than 0' }),
  method: Joi.string().valid(...PAYMENT_METHODS).required(),
});

/** Apply an authorized discount. */
const discountSchema = Joi.object({
  discount: Joi.number().min(0).required(),
});

module.exports = { generateBillSchema, paymentSchema, discountSchema };
