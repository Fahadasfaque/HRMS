const express = require('express');
const router = express.Router();
const {
  getPositions,
  getPositionById,
  createPosition,
  updatePosition,
  deletePosition,
  assignEmployee,
} = require('../controllers/positionController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, checkPermission('positions', 'read'), getPositions);
router.get('/:id', protect, checkPermission('positions', 'read'), getPositionById);
router.post('/', protect, checkPermission('positions', 'create'), createPosition);
router.patch('/:id', protect, checkPermission('positions', 'update'), updatePosition);
router.delete('/:id', protect, checkPermission('positions', 'delete'), deletePosition);
router.patch('/:id/assign', protect, checkPermission('positions', 'assign'), assignEmployee);

module.exports = router;
