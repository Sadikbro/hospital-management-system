/**
 * Central error handler (Coding Standard Rule 6).
 * @module middleware/errorHandler
 */

/**
 * Turns any error into a JSON response. Unknown errors become 500 without leaking details.
 * @param {Error} err - The error.
 * @param {object} req - Request.
 * @param {object} res - Response.
 * @param {Function} next - Unused, but Express needs four arguments.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let { message } = err;
  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID';
  } else if (err.name === 'ValidationError' && !err.statusCode) {
    status = 400;
  }
  if (status === 500) {
    console.error(err);
    message = 'Server error';
  }
  res.status(status).json({ message, ...(err.details ? { details: err.details } : {}) });
}

module.exports = errorHandler;
