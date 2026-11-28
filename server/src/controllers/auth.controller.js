/**
 * HTTP handlers for login and registration (F-01, F-02).
 * @module controllers/auth
 */
const authService = require('../services/auth.service');
const patientService = require('../services/patient.service');
const statsService = require('../services/stats.service');

/** POST /api/auth/login */
exports.login = async (req, res) => {
  res.json(await authService.login(req.body.username, req.body.password));
};

/** POST /api/auth/register: patient self-registration. */
exports.register = async (req, res) => {
  const patient = await patientService.registerSelf(req.body);
  res.status(201).json({ message: `Registered. Your Patient ID is ${patient.patientNo}`, patient });
};

/** GET /api/auth/me */
exports.me = async (req, res) => {
  res.json(await authService.me(req.user.id));
};

/** GET /api/auth/summary: dashboard counts. */
exports.summary = async (req, res) => {
  res.json(await statsService.getSummary(req.user));
};
