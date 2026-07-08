const express = require('express');
const router = express.Router();
const { chatWithAssistant, getAttendanceBulletin } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const { aiLimiter } = require('../middleware/rateLimiter');

router.post('/assistant', protect, aiLimiter, checkPermission('ai', 'chat'), chatWithAssistant);
router.get('/attendance-bulletin', protect, aiLimiter, checkPermission('ai', 'summary'), getAttendanceBulletin);

module.exports = router;
