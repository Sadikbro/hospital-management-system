/**
 * /api/patients routes (F-02).
 * @module routes/patient
 */
const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { ROLES } = require('../utils/constants');
const { createPatientSchema, updatePatientSchema } = require('../validators/patient.validator');
const controller = require('../controllers/patient.controller');

const STAFF = [ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR, ROLES.LAB_TECH, ROLES.BILLING];

router.use(auth);
router.get('/', requireRole(...STAFF), h(controller.search));
router.post('/', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN), validate(createPatientSchema), h(controller.create));
router.get('/:id', h(controller.get));
router.patch('/:id', requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN, ROLES.PATIENT), validate(updatePatientSchema), h(controller.update));
router.get('/:id/history', requireRole(ROLES.DOCTOR, ROLES.PATIENT, ROLES.RECEPTIONIST), h(controller.history));

module.exports = router;
