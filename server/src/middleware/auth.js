/**
 * Verifies the JWT in the Authorization header and puts the user on req.user.
 * @module middleware/auth
 */
const jwt = require('jsonwebtoken');
const { UnauthorizedError } = require('../utils/errors');

/**
 * Express middleware: requires a valid "Bearer <token>" header.
 * @param {object} req - Request.
 * @param {object} res - Response.
 * @param {Function} next - Next middleware.
 */
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    next(new UnauthorizedError());
    return;
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: payload.sub,
      role: payload.role,
      name: payload.name,
      patientId: payload.patientId || null,
      doctorId: payload.doctorId || null,
    };
    next();
  } catch (err) {
    next(new UnauthorizedError('Session expired, please log in again'));
  }
}

module.exports = auth;
