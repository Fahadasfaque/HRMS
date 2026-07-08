const express = require('express');
const router = express.Router();
const {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, checkPermission('departments', 'read'), getDepartments);
router.get('/:id', protect, checkPermission('departments', 'read'), getDepartmentById);
router.post('/', protect, checkPermission('departments', 'create'), createDepartment);
router.patch('/:id', protect, checkPermission('departments', 'update'), updateDepartment);
router.delete('/:id', protect, checkPermission('departments', 'delete'), deleteDepartment);

module.exports = router;
