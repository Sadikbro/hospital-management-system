/**
 * HTTP handlers for patients (F-02).
 * @module controllers/patient
 */
const patientService = require('../services/patient.service');

/** GET /api/patients?q= */
exports.search = async (req, res) => {
  res.json(await patientService.searchPatients(req.query.q));
};

/** POST /api/patients */
exports.create = async (req, res) => {
  res.status(201).json(await patientService.createPatient(req.body, { force: req.body.force }));
};

/** GET /api/patients/:id */
exports.get = async (req, res) => {
  res.json(await patientService.getPatient(req.params.id, req.user));
};

/** PATCH /api/patients/:id */
exports.update = async (req, res) => {
  res.json(await patientService.updatePatient(req.params.id, req.body, req.user));
};

/** GET /api/patients/:id/history */
exports.history = async (req, res) => {
  res.json(await patientService.getHistory(req.params.id, req.user));
};
