/**
 * Wraps an async controller so rejected promises reach the error handler.
 * @module middleware/asyncHandler
 */

/**
 * @param {Function} fn - Async (req, res, next) handler.
 * @returns {Function} Express handler.
 */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
