const express = require('express');
const router = express.Router();
const {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, getTasks); // Scoping verified dynamically inside controller
router.post('/', protect, checkPermission('tasks', 'create'), createTask);
router.patch('/:id', protect, updateTask); // Scoped dynamically inside controller
router.delete('/:id', protect, checkPermission('tasks', 'delete'), deleteTask);

module.exports = router;
