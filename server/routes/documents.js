const express = require('express');
const router = express.Router();
const {
  getDocuments,
  uploadDocument,
  deleteDocument,
} = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, checkPermission('documents', 'read'), getDocuments);
router.post('/', protect, checkPermission('documents', 'create'), uploadDocument);
router.delete('/:id', protect, checkPermission('documents', 'delete'), deleteDocument);

module.exports = router;
