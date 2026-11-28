/**
 * /api/appointments routes (F-05, F-06, F-07).
 * @module routes/appointment
 */
const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { ROLES } = require('../utils/constants');
const {
  bookSchema, rescheduleSchema, cancelSchema, statusSchema,
} = require('../validators/appointment.validator');
const controller = require('../controllers/appointment.controller');

const BOOKERS = [ROLES.PATIENT, ROLES.RECEPTIONIST];

router.use(auth);
router.get('/', h(controller.list));
router.get('/schedule', requireRole(ROLES.DOCTOR), h(controller.schedule));
router.post('/', requireRole(...BOOKERS), validate(bookSchema), h(controller.book));
router.patch('/:id/reschedule', requireRole(...BOOKERS), validate(rescheduleSchema), h(controller.reschedule));
router.patch('/:id/cancel', requireRole(...BOOKERS), validate(cancelSchema), h(controller.cancel));
router.patch('/:id/status', requireRole(ROLES.DOCTOR), validate(statusSchema), h(controller.updateStatus));

module.exports = router;
