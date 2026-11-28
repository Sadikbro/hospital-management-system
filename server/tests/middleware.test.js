/**
 * Tests for auth, role and validation middleware and the error handler.
 */
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const auth = require('../src/middleware/auth');
const requireRole = require('../src/middleware/requireRole');
const validate = require('../src/middleware/validate');
const errorHandler = require('../src/middleware/errorHandler');
const { ForbiddenError, UnauthorizedError, NotFoundError } = require('../src/utils/errors');

process.env.JWT_SECRET = 'test-secret';

const fakeRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

describe('auth', () => {
  test('puts the user on the request for a valid token', () => {
    const token = jwt.sign({ sub: 'u1', role: 'doctor', doctorId: 'd1' }, 'test-secret');
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();
    auth(req, {}, next);
    expect(req.user).toMatchObject({ id: 'u1', role: 'doctor', doctorId: 'd1' });
    expect(next).toHaveBeenCalledWith();
  });

  test.each([undefined, 'Bearer', 'Basic abc', 'Bearer not-a-jwt'])('rejects header %p', (header) => {
    const next = jest.fn();
    auth({ headers: { authorization: header } }, {}, next);
    expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });
});

describe('requireRole', () => {
  test('lets an allowed role through', () => {
    const next = jest.fn();
    requireRole('doctor')({ user: { role: 'doctor' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  test('blocks other roles', () => {
    const next = jest.fn();
    requireRole('doctor')({ user: { role: 'patient' } }, {}, next);
    expect(next.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });
});

describe('validate', () => {
  const schema = Joi.object({ age: Joi.number().min(0).required() });

  test('strips unknown fields', () => {
    const req = { body: { age: 3, extra: 'x' } };
    validate(schema)(req, {}, jest.fn());
    expect(req.body).toEqual({ age: 3 });
  });

  test('returns field errors', () => {
    const next = jest.fn();
    validate(schema)({ body: { age: -1 } }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(400);
    expect(next.mock.calls[0][0].details.fields[0].field).toBe('age');
  });
});

describe('errorHandler', () => {
  test('uses the status of an AppError', () => {
    const res = fakeRes();
    errorHandler(new NotFoundError('Gone'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: 'Gone' });
  });

  test('hides details of unexpected errors', () => {
    const res = fakeRes();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    errorHandler(new Error('db password leaked'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Server error' });
  });

  test('turns a bad ObjectId into 400', () => {
    const res = fakeRes();
    errorHandler(Object.assign(new Error('x'), { name: 'CastError' }), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
