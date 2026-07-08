const express = require('express');
const router = express.Router();
const {
  getLeaveBalances,
  applyLeave,
  getLeaves,
  reviewLeave,
  checkLeaveConflicts,
} = require('../controllers/leaveController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const { validateBody, leaveSchema } = require('../middleware/validate');

router.get('/balances', protect, checkPermission('leaves', 'read_own'), getLeaveBalances);
router.post('/', protect, checkPermission('leaves', 'create_own'), validateBody(leaveSchema), applyLeave);
router.get('/', protect, checkPermission('leaves', 'read'), getLeaves);
router.patch('/:id/review', protect, checkPermission('leaves', 'approve'), reviewLeave);
router.get('/:id/conflicts', protect, checkPermission('leaves', 'approve'), checkLeaveConflicts);

module.exports = router;
