/**
 * /api/lab routes (F-10, F-11).
 * @module routes/lab
 */
const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { ROLES } = require('../utils/constants');
const {
  labRequestSchema, labStatusSchema, labResultSchema, rejectSchema,
} = require('../validators/lab.validator');
const controller = require('../controllers/lab.controller');

const TECH = requireRole(ROLES.LAB_TECH);

router.use(auth);
router.get('/tests', h(controller.catalog));
router.get('/requests', requireRole(ROLES.LAB_TECH, ROLES.DOCTOR, ROLES.PATIENT), h(controller.list));
router.post('/requests', requireRole(ROLES.DOCTOR), validate(labRequestSchema), h(controller.request));
router.patch('/requests/:id/cancel', requireRole(ROLES.DOCTOR), h(controller.cancel));
router.patch('/requests/:id/status', TECH, validate(labStatusSchema), h(controller.updateStatus));
router.put('/requests/:id/result', TECH, validate(labResultSchema), h(controller.enterResult));
router.patch('/requests/:id/verify', TECH, h(controller.verify));
router.patch('/requests/:id/reject', TECH, validate(rejectSchema), h(controller.reject));

module.exports = router;
