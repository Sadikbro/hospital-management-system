/**
 * /api/bills routes (F-12).
 * @module routes/billing
 */
const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { ROLES } = require('../utils/constants');
const { generateBillSchema, paymentSchema, discountSchema } = require('../validators/billing.validator');
const controller = require('../controllers/billing.controller');

const CASHIER = requireRole(ROLES.BILLING);

router.use(auth);
router.get('/', requireRole(ROLES.BILLING, ROLES.PATIENT), h(controller.list));
router.get('/unbilled/:patientId', CASHIER, h(controller.unbilled));
router.post('/', CASHIER, validate(generateBillSchema), h(controller.generate));
router.get('/:id', requireRole(ROLES.BILLING, ROLES.PATIENT), h(controller.get));
router.patch('/:id/discount', CASHIER, validate(discountSchema), h(controller.discount));
router.post('/:id/payments', CASHIER, validate(paymentSchema), h(controller.pay));

module.exports = router;
