const express = require('express');
const router = express.Router();
const {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, checkPermission('employees', 'read'), getEmployees);
router.get('/:id', protect, checkPermission('employees', 'read'), getEmployeeById);
router.post('/', protect, checkPermission('employees', 'create'), createEmployee);
router.patch('/:id', protect, checkPermission('employees', 'update'), updateEmployee);
router.delete('/:id', protect, checkPermission('employees', 'delete'), deleteEmployee);

module.exports = router;
