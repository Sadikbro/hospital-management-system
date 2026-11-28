/**
 * Role-based access control.
 * @module middleware/requireRole
 */
const { ForbiddenError } = require('../utils/errors');

/**
 * Creates middleware that only lets the listed roles through.
 * @param {...string} roles - Allowed roles (see ROLES).
 * @returns {Function} Express middleware.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new ForbiddenError());
      return;
    }
    next();
  };
}

module.exports = requireRole;
