const express = require('express');
const router = express.Router();
const {
  getTodayStatus,
  checkIn,
  checkOut,
  getAttendanceRecords,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/today', protect, checkPermission('attendance', 'check_in_out'), getTodayStatus);
router.post('/check-in', protect, checkPermission('attendance', 'check_in_out'), checkIn);
router.post('/check-out', protect, checkPermission('attendance', 'check_in_out'), checkOut);
router.get('/', protect, checkPermission('attendance', 'read'), getAttendanceRecords);

module.exports = router;
