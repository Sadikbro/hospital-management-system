/**
 * /api/diagnoses and /api/prescriptions routes (F-08, F-09).
 * @module routes/clinical
 */
const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { ROLES } = require('../utils/constants');
const { diagnosisSchema, updateDiagnosisSchema } = require('../validators/diagnosis.validator');
const { prescriptionSchema, cancelPrescriptionSchema } = require('../validators/prescription.validator');
const controller = require('../controllers/clinical.controller');

const diagnosisRouter = express.Router();
diagnosisRouter.use(auth, requireRole(ROLES.DOCTOR));
diagnosisRouter.post('/', validate(diagnosisSchema), h(controller.createDiagnosis));
diagnosisRouter.get('/by-appointment/:appointmentId', h(controller.byAppointment));
diagnosisRouter.get('/:id', h(controller.getDiagnosis));
diagnosisRouter.patch('/:id', validate(updateDiagnosisSchema), h(controller.updateDiagnosis));

const prescriptionRouter = express.Router();
prescriptionRouter.use(auth);
prescriptionRouter.get('/medicines', requireRole(ROLES.DOCTOR), h(controller.medicines));
prescriptionRouter.post('/', requireRole(ROLES.DOCTOR), validate(prescriptionSchema), h(controller.createPrescription));
prescriptionRouter.get('/:id', requireRole(ROLES.DOCTOR, ROLES.PATIENT), h(controller.getPrescription));
prescriptionRouter.patch('/:id/cancel', requireRole(ROLES.DOCTOR), validate(cancelPrescriptionSchema), h(controller.cancelPrescription));

module.exports = { diagnosisRouter, prescriptionRouter };
