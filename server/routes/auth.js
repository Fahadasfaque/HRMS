const express = require('express');
const router = express.Router();
const {
  requestOtp,
  verifyOtp,
  loginWithPassword,
  refreshAccessToken,
  logout,
} = require('../controllers/authController');
const { otpLimiter, loginLimiter } = require('../middleware/rateLimiter');
const { protect } = require('../middleware/auth');
const {
  validateBody,
  requestOtpSchema,
  verifyOtpSchema,
  loginSchema,
} = require('../middleware/validate');

router.post('/request-otp', otpLimiter, validateBody(requestOtpSchema), requestOtp);
router.post('/verify-otp', validateBody(verifyOtpSchema), verifyOtp);
router.post('/login', loginLimiter, validateBody(loginSchema), loginWithPassword);
router.post('/refresh', refreshAccessToken);
router.post('/logout', protect, logout);

module.exports = router;
