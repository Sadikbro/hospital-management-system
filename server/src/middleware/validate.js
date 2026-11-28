/**
 * Validates req.body against a Joi schema (Coding Standard Rule 7).
 * @module middleware/validate
 */
const { ValidationError } = require('../utils/errors');

/**
 * Creates validation middleware. Unknown fields are removed.
 * @param {object} schema - Joi schema for the body.
 * @param {string} [source='body'] - Request property to validate.
 * @returns {Function} Express middleware.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const options = { abortEarly: false, stripUnknown: true };
    const { error, value } = schema.validate(req[source], options);
    if (error) {
      const fields = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
      next(new ValidationError(fields[0].message, { fields }));
      return;
    }
    req[source] = value;
    next();
  };
}

module.exports = validate;
