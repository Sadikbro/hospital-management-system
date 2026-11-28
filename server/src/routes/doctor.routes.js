/**
 * /api/doctors routes (F-03, F-04).
 * @module routes/doctor
 */
const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { ROLES } = require('../utils/constants');
const { createDoctorSchema, updateDoctorSchema } = require('../validators/doctor.validator');
const controller = require('../controllers/doctor.controller');

router.use(auth);
router.get('/', h(controller.list));
router.get('/specializations', h(controller.specializations));
router.post('/', requireRole(ROLES.ADMIN), validate(createDoctorSchema), h(controller.create));
router.get('/:id', h(controller.get));
router.patch('/:id', requireRole(ROLES.ADMIN), validate(updateDoctorSchema), h(controller.update));
router.get('/:id/slots', h(controller.slots));

module.exports = router;
