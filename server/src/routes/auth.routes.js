/**
 * /api/auth routes (F-01).
 * @module routes/auth
 */
const router = require('express').Router();
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const h = require('../middleware/asyncHandler');
const { loginSchema, registerSchema } = require('../validators/auth.validator');
const controller = require('../controllers/auth.controller');

router.post('/login', validate(loginSchema), h(controller.login));
router.post('/register', validate(registerSchema), h(controller.register));
router.get('/me', auth, h(controller.me));
router.get('/summary', auth, h(controller.summary));

module.exports = router;
