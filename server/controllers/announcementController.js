const Announcement = require('../models/Announcement');
const AnnouncementComment = require('../models/AnnouncementComment');
const Employee = require('../models/Employee');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

/**
 * @desc    Get announcements (visible to the logged-in user)
 * @route   GET /api/announcements
 * @access  Private
 */
const getAnnouncements = async (req, res) => {
  try {
    let query = {};

    if (req.user.role !== 'Admin') {
      // Scoped filters
      const conditions = [
        { postedBy: req.user._id },
        { targetRole: 'All' },
      ];

      if (req.user.role === 'Manager') {
        conditions.push({ targetRole: 'Managers' });
      } else if (req.user.role === 'Employee') {
        conditions.push({ targetRole: 'Employees' });
      }

      if (req.employee && req.employee.department) {
        conditions.push({ targetDepartment: req.employee.department._id });
      }

      query = { $or: conditions };
    }

    const announcements = await Announcement.find(query)
      .populate('postedBy', 'email')
      .populate('targetDepartment', 'name')
      .sort({ pinned: -1, createdAt: -1 });

    const announcementIds = announcements.map((a) => a._id);
    const comments = await AnnouncementComment.find({ announcement: { $in: announcementIds } })
      .populate('author', 'email')
      .sort({ createdAt: 1 });

    const announcementsWithComments = announcements.map((ann) => {
      const annComments = comments.filter(
        (c) => c.announcement.toString() === ann._id.toString()
      );
      return {
        ...ann.toObject(),
        comments: annComments,
      };
    });

    res.status(200).json(announcementsWithComments);
  } catch (error) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ message: 'Error retrieving notices feed' });
  }
};

/**
 * @desc    Create Announcement
 * @route   POST /api/announcements
 * @access  Private (Admin / Manager only)
 */
const createAnnouncement = async (req, res) => {
  if (req.user.role !== 'Admin' && req.user.role !== 'Manager') {
    return res.status(403).json({ message: 'Access denied: Employees cannot post announcements' });
  }

  const { title, content, targetRole, targetDepartment, pinned } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }

  try {
    let deptId = targetDepartment || null;

    if (req.user.role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(403).json({ message: 'Manager profile department assignment required to post' });
      }
      deptId = req.employee.department._id.toString();
    }

    const announcement = await Announcement.create({
      title,
      content,
      postedBy: req.user._id,
      targetRole: targetRole || 'All',
      targetDepartment: deptId,
      pinned: req.user.role === 'Admin' ? (pinned || false) : false,
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Announcement Posted',
      resource: 'Announcement',
      details: {
        announcementId: announcement._id,
        title,
        targetRole,
        targetDepartment: deptId,
      },
    });

    // Dispatch Notifications to target audience
    let notifyUserIds = [];
    if (deptId) {
      const matchingEmployees = await Employee.find({ department: deptId }).populate('user');
      notifyUserIds = matchingEmployees.filter((e) => e.user && e.user._id).map((e) => e.user._id);
    } else {
      let roleQuery = {};
      if (targetRole === 'Managers') {
        roleQuery = { role: 'Manager' };
      } else if (targetRole === 'Employees') {
        roleQuery = { role: 'Employee' };
      } else {
        roleQuery = { role: { $in: ['Manager', 'Employee'] } };
      }
      const users = await User.find(roleQuery).select('_id');
      notifyUserIds = users.map((u) => u._id);
    }

    // Exclude sender
    notifyUserIds = notifyUserIds.filter(
      (uid) => uid.toString() !== req.user._id.toString()
    );

    if (notifyUserIds.length > 0) {
      const notifications = notifyUserIds.map((uid) => ({
        recipient: uid,
        type: 'System',
        message: `New announcement: "${title}" posted by ${req.user.email}`,
      }));
      await Notification.insertMany(notifications);
    }

    const populatedAnnouncement = await Announcement.findById(announcement._id)
      .populate('postedBy', 'email')
      .populate('targetDepartment', 'name');

    res.status(201).json({
      message: 'Announcement posted successfully',
      announcement: {
        ...populatedAnnouncement.toObject(),
        comments: [],
      },
    });
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ message: 'Error publishing announcement' });
  }
};

/**
 * @desc    Delete Announcement
 * @route   DELETE /api/announcements/:id
 * @access  Private (Admin / Original Author only)
 */
const deleteAnnouncement = async (req, res) => {
  const { id } = req.params;

  try {
    const ann = await Announcement.findById(id);
    if (!ann) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    const isAdmin = req.user.role === 'Admin';
    const isAuthor = ann.postedBy.toString() === req.user._id.toString();

    if (!isAdmin && !isAuthor) {
      return res.status(403).json({ message: 'Access denied to delete announcement' });
    }

    await Announcement.findByIdAndDelete(id);
    await AnnouncementComment.deleteMany({ announcement: id });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Announcement Deleted',
      resource: 'Announcement',
      details: {
        announcementId: id,
        title: ann.title,
      },
    });

    res.status(200).json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    res.status(500).json({ message: 'Error deleting announcement record' });
  }
};

/**
 * @desc    Toggle pin status
 * @route   PATCH /api/announcements/:id/pin
 * @access  Private (Admin only)
 */
const togglePin = async (req, res) => {
  const { id } = req.params;

  try {
    const ann = await Announcement.findById(id);
    if (!ann) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    ann.pinned = !ann.pinned;
    await ann.save();

    res.status(200).json({
      message: `Announcement ${ann.pinned ? 'pinned' : 'unpinned'} successfully`,
      pinned: ann.pinned,
    });
  } catch (error) {
    console.error('Error toggling pin status:', error);
    res.status(500).json({ message: 'Error toggling pin status' });
  }
};

/**
 * @desc    Add comment to announcement
 * @route   POST /api/announcements/:id/comments
 * @access  Private
 */
const addComment = async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ message: 'Comment text is required' });
  }

  try {
    const ann = await Announcement.findById(id);
    if (!ann) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    const comment = await AnnouncementComment.create({
      announcement: id,
      author: req.user._id,
      text,
    });

    const populatedComment = await AnnouncementComment.findById(comment._id).populate(
      'author',
      'email'
    );

    res.status(201).json({
      message: 'Comment posted successfully',
      comment: populatedComment,
    });
  } catch (error) {
    console.error('Error posting comment:', error);
    res.status(500).json({ message: 'Error saving comment' });
  }
};

/**
 * @desc    Delete comment
 * @route   DELETE /api/announcements/:id/comments/:commentId
 * @access  Private
 */
const deleteComment = async (req, res) => {
  const { commentId } = req.params;

  try {
    const comment = await AnnouncementComment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const isAdmin = req.user.role === 'Admin';
    const isAuthor = comment.author.toString() === req.user._id.toString();

    if (!isAdmin && !isAuthor) {
      return res.status(403).json({ message: 'Access denied to delete comment' });
    }

    await AnnouncementComment.findByIdAndDelete(commentId);

    res.status(200).json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ message: 'Error deleting comment record' });
  }
};

module.exports = {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  togglePin,
  addComment,
  deleteComment,
};
