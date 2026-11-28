/**
 * HTTP handlers for diagnoses and prescriptions (F-08, F-09).
 * @module controllers/clinical
 */
const diagnosisService = require('../services/diagnosis.service');
const prescriptionService = require('../services/prescription.service');

/** POST /api/diagnoses */
exports.createDiagnosis = async (req, res) => {
  res.status(201).json(await diagnosisService.recordDiagnosis(req.body, req.user));
};

/** GET /api/diagnoses/:id */
exports.getDiagnosis = async (req, res) => {
  res.json(await diagnosisService.getDiagnosis(req.params.id));
};

/** GET /api/diagnoses/by-appointment/:appointmentId */
exports.byAppointment = async (req, res) => {
  res.json(await diagnosisService.findByAppointment(req.params.appointmentId));
};

/** PATCH /api/diagnoses/:id */
exports.updateDiagnosis = async (req, res) => {
  res.json(await diagnosisService.updateDiagnosis(req.params.id, req.body, req.user));
};

/** POST /api/prescriptions */
exports.createPrescription = async (req, res) => {
  res.status(201).json(await prescriptionService.createPrescription(req.body, req.user));
};

/** GET /api/prescriptions/:id */
exports.getPrescription = async (req, res) => {
  res.json(await prescriptionService.getPrescription(req.params.id, req.user));
};

/** PATCH /api/prescriptions/:id/cancel */
exports.cancelPrescription = async (req, res) => {
  res.json(await prescriptionService.cancelPrescription(req.params.id, req.body.reason, req.user));
};

/** GET /api/prescriptions/medicines?q= */
exports.medicines = async (req, res) => {
  res.json(await prescriptionService.searchMedicines(req.query.q));
};
