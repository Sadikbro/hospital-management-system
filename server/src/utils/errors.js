/**
 * Application error classes. The central error handler turns them into
 * JSON responses with the matching HTTP status code.
 * @module utils/errors
 */
/* eslint-disable max-classes-per-file */

/** Base class for errors that carry an HTTP status code. */
class AppError extends Error {
  /**
   * @param {string} message - Message shown to the user.
   * @param {number} statusCode - HTTP status code.
   * @param {object} [details] - Extra data for the client.
   */
  constructor(message, statusCode, details) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
  }
}

/** 400: input failed validation. */
class ValidationError extends AppError {
  constructor(message, details) { super(message, 400, details); }
}

/** 401: not logged in or wrong credentials. */
class UnauthorizedError extends AppError {
  constructor(message = 'Please log in') { super(message, 401); }
}

/** 403: logged in but not allowed. */
class ForbiddenError extends AppError {
  constructor(message = 'You are not allowed to do this') { super(message, 403); }
}

/** 404: record does not exist. */
class NotFoundError extends AppError {
  constructor(message = 'Record not found') { super(message, 404); }
}

/** 409: request conflicts with current data (duplicate, slot taken). */
class ConflictError extends AppError {
  constructor(message, details) { super(message, 409, details); }
}

/** 422: status change not allowed by the state diagram. */
class InvalidStatusError extends AppError {
  constructor(message) { super(message, 422); }
}

/** 423: account locked after too many failed logins. */
class LockedError extends AppError {
  constructor(message) { super(message, 423); }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  InvalidStatusError,
  LockedError,
};
