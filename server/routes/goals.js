const express = require('express');
const router = express.Router();
const {
  getGoals,
  createGoal,
  updateGoal,
  addGoalCheckIn,
  deleteGoal,
} = require('../controllers/goalController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, getGoals); // Scoping is done dynamically in the controller
router.post('/', protect, checkPermission('goals', 'create'), createGoal);
router.patch('/:id', protect, updateGoal); // Field & role permission scoping done dynamically in controller
router.post('/:id/checkin', protect, addGoalCheckIn); // Scope validation done dynamically in controller
router.delete('/:id', protect, checkPermission('goals', 'delete'), deleteGoal);

module.exports = router;
