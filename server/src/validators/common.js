/**
 * Reusable Joi pieces.
 * @module validators/common
 */
const Joi = require('joi');

/** A MongoDB ObjectId as a 24-character hex string. */
const objectId = () => Joi.string().hex().length(24);
/** A calendar date as YYYY-MM-DD. */
const dateString = () => Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({
  'string.pattern.base': 'Date must be in YYYY-MM-DD format',
});
/** A time as HH:mm (24-hour). */
const timeString = () => Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).messages({
  'string.pattern.base': 'Time must be in HH:mm format',
});
/** A Bangladeshi or international phone number. */
const phone = () => Joi.string().trim().pattern(/^\+?[0-9]{10,14}$/).messages({
  'string.pattern.base': 'Phone must have 10 to 14 digits',
});

module.exports = {
  objectId, dateString, timeString, phone,
};
