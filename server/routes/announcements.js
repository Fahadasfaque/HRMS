const express = require('express');
const router = express.Router();
const {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  togglePin,
  addComment,
  deleteComment,
} = require('../controllers/announcementController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, checkPermission('announcements', 'read'), getAnnouncements);
router.post('/', protect, createAnnouncement); // Handled dynamically in controller depending on manager/admin permissions
router.delete('/:id', protect, deleteAnnouncement); // Author/Admin check done dynamically in controller
router.patch('/:id/pin', protect, checkPermission('announcements', 'pin'), togglePin);
router.post('/:id/comments', protect, checkPermission('announcements', 'comment'), addComment);
router.delete('/:id/comments/:commentId', protect, deleteComment); // Author/Admin check done dynamically in controller

module.exports = router;
