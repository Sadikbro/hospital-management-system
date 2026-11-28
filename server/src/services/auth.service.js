/**
 * Login, lockout and token issuing (Module A, F-01).
 * @module services/auth
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const {
  ROLES, MAX_FAILED_LOGINS, LOCK_MINUTES,
} = require('../utils/constants');
const { UnauthorizedError, LockedError, ConflictError } = require('../utils/errors');
const { MS_PER_MINUTE } = require('../utils/time');

const BCRYPT_ROUNDS = 10;
const INVALID_LOGIN = 'Invalid username or password';

/**
 * Hashes a plain password.
 * @param {string} password - Plain password.
 * @returns {Promise<string>} bcrypt hash.
 */
function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Checks whether an account is currently locked.
 * @param {object} user - User document.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {boolean} True while the lock is active.
 */
function isLocked(user, now = new Date()) {
  return Boolean(user.lockUntil) && new Date(user.lockUntil) > now;
}

/**
 * Signs a JWT for a user.
 * @param {object} user - User document.
 * @returns {string} Signed token.
 */
function issueToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      name: user.name,
      patientId: user.patientId ? String(user.patientId) : null,
      doctorId: user.doctorId ? String(user.doctorId) : null,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
  );
}

/**
 * Records a failed attempt and locks the account on the fifth one (UC-01 A2).
 * @param {object} user - User document.
 * @param {Date} now - Current time.
 * @returns {Promise<void>}
 */
async function registerFailedAttempt(user, now) {
  const target = user;
  target.failedLogins = (target.failedLogins || 0) + 1;
  if (target.failedLogins >= MAX_FAILED_LOGINS) {
    target.lockUntil = new Date(now.getTime() + LOCK_MINUTES * MS_PER_MINUTE);
    target.failedLogins = 0;
  }
  await target.save();
}

/**
 * Checks credentials and returns a token plus the public user data.
 * @param {string} username - Username.
 * @param {string} password - Plain password.
 * @param {Date} [now=new Date()] - Current time (injected for tests).
 * @returns {Promise<{token: string, user: object}>} Login result.
 * @throws {UnauthorizedError} Wrong username or password, or inactive account.
 * @throws {LockedError} Account locked after too many failures.
 */
async function login(username, password, now = new Date()) {
  const user = await User.findOne({ username: String(username).toLowerCase().trim() });
  if (!user || user.status !== 'ACTIVE') {
    throw new UnauthorizedError(INVALID_LOGIN);
  }
  if (isLocked(user, now)) {
    throw new LockedError(`Account locked after ${MAX_FAILED_LOGINS} failed attempts. Try again in ${LOCK_MINUTES} minutes.`);
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    await registerFailedAttempt(user, now);
    throw new UnauthorizedError(INVALID_LOGIN);
  }
  user.failedLogins = 0;
  user.lockUntil = null;
  user.lastLogin = now;
  await user.save();
  return { token: issueToken(user), user: user.toJSON() };
}

/**
 * Creates a login account.
 * @param {{username: string, password: string, name: string, role: string}} data - Account data.
 * @param {object} [links] - Optional patientId or doctorId to link.
 * @returns {Promise<object>} New user.
 * @throws {ConflictError} Username already taken.
 */
async function createUser({
  username, password, name, role,
}, links = {}) {
  const existing = await User.findOne({ username: String(username).toLowerCase() });
  if (existing) {
    throw new ConflictError('Username is already taken');
  }
  return User.create({
    username, name, role, passwordHash: await hashPassword(password), ...links,
  });
}

/**
 * Returns the profile of the logged-in user.
 * @param {string} userId - User ID.
 * @returns {Promise<object>} User plus doctor profile if any.
 */
async function me(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new UnauthorizedError();
  }
  const doctor = user.role === ROLES.DOCTOR ? await Doctor.findById(user.doctorId) : null;
  return { ...user.toJSON(), doctor };
}

module.exports = {
  hashPassword, isLocked, issueToken, login, createUser, me,
};
