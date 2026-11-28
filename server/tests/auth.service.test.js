/**
 * Tests for login and account lockout (F-01).
 */
jest.mock('../src/models/User', () => ({ findOne: jest.fn(), findById: jest.fn(), create: jest.fn() }));
jest.mock('../src/models/Doctor', () => ({ findById: jest.fn() }));

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const { login, isLocked, createUser } = require('../src/services/auth.service');
const { UnauthorizedError, LockedError, ConflictError } = require('../src/utils/errors');

process.env.JWT_SECRET = 'test-secret';
const NOW = new Date('2026-11-28T10:00:00Z');
let hash;

beforeAll(async () => {
  hash = await bcrypt.hash('password123', 4);
});

/**
 * Builds a fake user document.
 * @param {object} fields - Overrides.
 * @returns {object} User.
 */
function fakeUser(fields = {}) {
  return {
    _id: 'u1',
    username: 'doctor',
    name: 'Dr. Test',
    role: 'doctor',
    status: 'ACTIVE',
    passwordHash: hash,
    failedLogins: 0,
    lockUntil: null,
    doctorId: 'd1',
    save: jest.fn(),
    toJSON() { return { _id: this._id, role: this.role }; },
    ...fields,
  };
}

describe('login', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns a token with the role for correct credentials', async () => {
    User.findOne.mockResolvedValue(fakeUser());
    const { token } = await login('doctor', 'password123', NOW);
    const payload = jwt.verify(token, 'test-secret');
    expect(payload.role).toBe('doctor');
    expect(payload.doctorId).toBe('d1');
  });

  test('rejects a wrong password and counts the attempt', async () => {
    const user = fakeUser();
    User.findOne.mockResolvedValue(user);
    await expect(login('doctor', 'wrong-pass', NOW)).rejects.toThrow(UnauthorizedError);
    expect(user.failedLogins).toBe(1);
  });

  test('rejects an unknown username with the same message', async () => {
    User.findOne.mockResolvedValue(null);
    await expect(login('nobody', 'password123', NOW)).rejects.toThrow('Invalid username or password');
  });

  // Boundary: the 4th failure does not lock, the 5th does
  test('the fourth failure does not lock the account', async () => {
    const user = fakeUser({ failedLogins: 3 });
    User.findOne.mockResolvedValue(user);
    await expect(login('doctor', 'bad', NOW)).rejects.toThrow(UnauthorizedError);
    expect(user.lockUntil).toBeNull();
  });

  test('the fifth failure locks the account for 15 minutes', async () => {
    const user = fakeUser({ failedLogins: 4 });
    User.findOne.mockResolvedValue(user);
    await expect(login('doctor', 'bad', NOW)).rejects.toThrow(UnauthorizedError);
    expect(user.lockUntil.getTime() - NOW.getTime()).toBe(15 * 60 * 1000);
  });

  test('a locked account is refused even with the right password', async () => {
    User.findOne.mockResolvedValue(fakeUser({ lockUntil: new Date(NOW.getTime() + 60000) }));
    await expect(login('doctor', 'password123', NOW)).rejects.toThrow(LockedError);
  });

  test('an inactive account is refused', async () => {
    User.findOne.mockResolvedValue(fakeUser({ status: 'INACTIVE' }));
    await expect(login('doctor', 'password123', NOW)).rejects.toThrow(UnauthorizedError);
  });
});

describe('isLocked', () => {
  test('is false exactly when the lock ends', () => {
    expect(isLocked({ lockUntil: NOW }, NOW)).toBe(false);
  });
  test('is true one millisecond before', () => {
    expect(isLocked({ lockUntil: new Date(NOW.getTime() + 1) }, NOW)).toBe(true);
  });
});

describe('createUser', () => {
  test('refuses a taken username', async () => {
    User.findOne.mockResolvedValue(fakeUser());
    await expect(createUser({
      username: 'doctor', password: 'x', name: 'x', role: 'doctor',
    })).rejects.toThrow(ConflictError);
  });
});
