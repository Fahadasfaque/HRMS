const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { sendLeaveStatusEmail } = require('../services/email');
const { analyzeLeaveConflicts } = require('../services/ai');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const Holiday = require('../models/Holiday');

// Standard annual quotas per leave type
const LEAVE_QUOTAS = {
  Sick: 10,
  Casual: 12,
  Earned: 15,
};

/**
 * Helper to calculate remaining leave balances for an employee.
 */
const calculateBalances = async (employeeId) => {
  // Aggregate days taken/pending for each leave type
  const leaves = await Leave.find({
    employee: employeeId,
    status: { $in: ['Approved', 'Pending'] },
  });

  const used = { Sick: 0, Casual: 0, Earned: 0 };
  leaves.forEach((l) => {
    if (used[l.leaveType] !== undefined) {
      used[l.leaveType] += l.totalDays;
    }
  });

  return {
    Sick: Math.max(0, LEAVE_QUOTAS.Sick - used.Sick),
    Casual: Math.max(0, LEAVE_QUOTAS.Casual - used.Casual),
    Earned: Math.max(0, LEAVE_QUOTAS.Earned - used.Earned),
  };
};

/**
 * @desc    Get leave balances for the logged-in employee
 * @route   GET /api/leaves/balances
 * @access  Private (Employee)
 */
const getLeaveBalances = async (req, res) => {
  if (!req.employee) {
    return res.status(400).json({ message: 'Employee profile not found' });
  }

  try {
    const balances = await calculateBalances(req.employee._id);
    res.status(200).json(balances);
  } catch (error) {
    console.error('Error fetching balances:', error);
    res.status(500).json({ message: 'Error fetching leave balances' });
  }
};

/**
 * @desc    Apply for leave
 * @route   POST /api/leaves
 * @access  Private (Employee self-service)
 */
const applyLeave = async (req, res) => {
  if (!req.employee) {
    return res.status(400).json({ message: 'Employee profile not found' });
  }

  const { leaveType, startDate, endDate, reason } = req.body;

  if (!leaveType || !startDate || !endDate || !reason) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  try {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return res.status(400).json({ message: 'End date cannot be prior to start date' });
    }

    // Calculate total days excluding weekends and public holidays
    const holidays = await Holiday.find({
      date: { $gte: start, $lte: end },
    });
    const holidayDateStrings = holidays.map((h) => h.date.toDateString());

    let totalDays = 0;
    let currentDate = new Date(start);
    while (currentDate <= end) {
      const dayOfWeek = currentDate.getDay(); // 0 = Sunday, 6 = Saturday
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const isHoliday = holidayDateStrings.includes(currentDate.toDateString());

      if (!isWeekend && !isHoliday) {
        totalDays++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    if (totalDays === 0) {
      return res.status(400).json({
        message: 'Requested leave dates contain only weekends or public holidays.',
      });
    }

    // Check remaining balance
    const balances = await calculateBalances(req.employee._id);
    const remaining = balances[leaveType];

    if (totalDays > remaining) {
      return res.status(400).json({
        message: `Insufficient leave balance. You requested ${totalDays} working day(s), but only have ${remaining} day(s) of ${leaveType} leave remaining.`,
      });
    }

    const leave = await Leave.create({
      employee: req.employee._id,
      leaveType,
      startDate: start,
      endDate: end,
      totalDays,
      reason: reason.trim(),
      status: 'Pending',
    });

    res.status(201).json({
      message: 'Leave application submitted successfully',
      leave,
    });
  } catch (error) {
    console.error('Error applying for leave:', error);
    res.status(500).json({ message: 'Error submitting leave application' });
  }
};

/**
 * @desc    Get leave requests (Filters and Pagination)
 * @route   GET /api/leaves
 * @access  Private
 */
const getLeaves = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // Scoping check
    if (req.permissionScope === 'team') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json({ leaves: [], totalPages: 0, currentPage: 1 });
      }
      // Query leaves of employees in manager's department
      const teamEmployees = await Employee.find({ department: req.employee.department._id }).select('_id');
      const teamIds = teamEmployees.map(e => e._id);
      query.employee = { $in: teamIds };
    } else if (req.permissionScope === 'own') {
      if (!req.employee) {
        return res.status(200).json({ leaves: [], totalPages: 0, currentPage: 1 });
      }
      query.employee = req.employee._id;
    }

    if (req.query.status) {
      query.status = req.query.status;
    }

    if (req.query.leaveType) {
      query.leaveType = req.query.leaveType;
    }

    // Search filter
    if (req.query.search && req.permissionScope !== 'own') {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      const matchedEmployees = await Employee.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
        ],
      }).select('_id');
      const matchedIds = matchedEmployees.map(e => e._id);

      if (query.employee) {
        if (query.employee.$in) {
          query.employee.$in = query.employee.$in.filter(id => matchedIds.some(mId => mId.toString() === id.toString()));
        } else {
          query.employee = matchedIds.includes(query.employee) ? query.employee : null;
        }
      } else {
        query.employee = { $in: matchedIds };
      }
    }

    const leaves = await Leave.find(query)
      .populate({
        path: 'employee',
        select: 'firstName lastName photo department position',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'position', select: 'title' },
        ],
      })
      .populate({
        path: 'reviewedBy',
        select: 'firstName lastName',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalLeaves = await Leave.countDocuments(query);
    const totalPages = Math.ceil(totalLeaves / limit);

    res.status(200).json({
      leaves,
      currentPage: page,
      totalPages,
      totalLeaves,
    });
  } catch (error) {
    console.error('Error fetching leaves:', error);
    res.status(500).json({ message: 'Error fetching leave logs' });
  }
};

/**
 * @desc    Approve or reject leave application
 * @route   PATCH /api/leaves/:id/review
 * @access  Private (Manager/Admin only)
 */
const reviewLeave = async (req, res) => {
  const { id } = req.params;
  const { status, rejectionReason } = req.body;

  if (!status || !['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status update. Must be Approved or Rejected.' });
  }

  try {
    const leave = await Leave.findById(id).populate({
      path: 'employee',
      populate: { path: 'user', select: 'email' },
    });

    if (!leave) {
      return res.status(404).json({ message: 'Leave application not found' });
    }

    // Manager scope validation
    if (req.permissionScope === 'team') {
      if (
        !req.employee.department ||
        !leave.employee.department ||
        req.employee.department._id.toString() !== leave.employee.department.toString()
      ) {
        return res.status(403).json({ message: 'Forbidden: Employee belongs to another department' });
      }
    }

    leave.status = status;
    leave.reviewedBy = req.employee ? req.employee._id : null;
    if (status === 'Rejected') {
      leave.rejectionReason = rejectionReason || 'Reason not provided by reviewer.';
    }
    
    await leave.save();

    // Create In-App Notification
    await Notification.create({
      recipient: leave.employee.user._id,
      type: 'Leave',
      message: `Your leave request for ${new Date(leave.startDate).toLocaleDateString('en-IN')} to ${new Date(leave.endDate).toLocaleDateString('en-IN')} has been ${status.toLowerCase()}.`,
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: `Leave Reviewed: ${status}`,
      resource: 'Leave',
      details: {
        leaveId: leave._id,
        employeeName: `${leave.employee.firstName} ${leave.employee.lastName}`,
        rejectionReason: leave.rejectionReason,
      },
    });

    // Trigger asynchronous email notification (does not block HTTP response)
    if (leave.employee && leave.employee.user && leave.employee.user.email) {
      const employeeName = `${leave.employee.firstName} ${leave.employee.lastName}`;
      sendLeaveStatusEmail(leave.employee.user.email, employeeName, leave).catch((err) =>
        console.error('Failed to send leave status email:', err.message)
      );
    }

    res.status(200).json({
      message: `Leave application successfully ${status.toLowerCase()}`,
      leave,
    });
  } catch (error) {
    console.error('Error reviewing leave:', error);
    res.status(500).json({ message: 'Error reviewing leave application' });
  }
};

/**
 * @desc    Analyze conflicts & overlapping team leaves for a leave request using AI
 * @route   GET /api/leaves/:id/conflicts
 * @access  Private (Manager/Admin only)
 */
const checkLeaveConflicts = async (req, res) => {
  const { id } = req.params;

  try {
    const leave = await Leave.findById(id).populate('employee');
    if (!leave) {
      return res.status(404).json({ message: 'Leave application not found' });
    }

    const { employee, startDate, endDate } = leave;

    // Query overlapping approved or pending leaves for employees in the same department (excluding this request)
    const overlapping = await Leave.find({
      _id: { $ne: leave._id },
      status: { $in: ['Approved', 'Pending'] },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    }).populate({
      path: 'employee',
      match: { department: employee.department }, // filter by same department
      select: 'firstName lastName department',
    });

    // Filter out leaves where populated employee is null (if department didn't match)
    const activeConflicts = overlapping.filter(l => l.employee !== null);

    // Call AI service to generate conflict analysis
    const conflictResult = await analyzeLeaveConflicts(leave, activeConflicts);

    res.status(200).json({
      overlappingCount: activeConflicts.length,
      conflicts: activeConflicts,
      aiAnalysis: conflictResult.summary,
    });
  } catch (error) {
    console.error('Error checking leave conflicts:', error);
    res.status(500).json({ message: 'Error checking leave conflicts' });
  }
};

module.exports = {
  getLeaveBalances,
  applyLeave,
  getLeaves,
  reviewLeave,
  checkLeaveConflicts,
};
