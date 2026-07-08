const Goal = require('../models/Goal');
const Employee = require('../models/Employee');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

/**
 * @desc    Get performance goals
 * @route   GET /api/goals
 * @access  Private
 */
const getGoals = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json([]);
      }
      const deptEmployees = await Employee.find({ department: req.employee.department._id }).select('_id');
      const empIds = deptEmployees.map((e) => e._id);
      query = { employee: { $in: empIds } };
    } else if (req.user.role === 'Employee') {
      if (!req.employee) {
        return res.status(200).json([]);
      }
      query = { employee: req.employee._id };
    }

    const goals = await Goal.find(query)
      .populate({
        path: 'employee',
        select: 'firstName lastName department position user',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'position', select: 'title' },
          { path: 'user', select: 'email' },
        ],
      })
      .populate('setBy', 'email')
      .populate('checkIns.author', 'email')
      .sort({ createdAt: -1 });

    res.status(200).json(goals);
  } catch (error) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ message: 'Error retrieving goals list' });
  }
};

/**
 * @desc    Create Performance Goal
 * @route   POST /api/goals
 * @access  Private (Manager only)
 */
const createGoal = async (req, res) => {
  const { employeeId, title, description, targetDate } = req.body;

  if (!employeeId || !title || !description || !targetDate) {
    return res.status(400).json({ message: 'EmployeeId, title, description, and targetDate are required' });
  }

  try {
    const targetEmployee = await Employee.findById(employeeId).populate('user');
    if (!targetEmployee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Verify manager controls this employee's department
    if (req.user.role === 'Manager') {
      if (
        !req.employee ||
        !req.employee.department ||
        targetEmployee.department.toString() !== req.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'You can only assign goals to your department employees' });
      }
    }

    const goal = await Goal.create({
      employee: employeeId,
      title,
      description,
      targetDate,
      setBy: req.user._id,
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Goal Set',
      resource: 'Goal',
      details: {
        goalId: goal._id,
        title,
        employeeName: `${targetEmployee.firstName} ${targetEmployee.lastName}`,
      },
    });

    // Notify Employee
    if (targetEmployee.user) {
      await Notification.create({
        recipient: targetEmployee.user._id,
        type: 'System',
        message: `A new performance goal has been assigned to you: "${title}"`,
      });
    }

    const populatedGoal = await Goal.findById(goal._id)
      .populate({
        path: 'employee',
        select: 'firstName lastName',
      })
      .populate('setBy', 'email');

    res.status(201).json({
      message: 'Goal assigned successfully',
      goal: populatedGoal,
    });
  } catch (error) {
    console.error('Error creating goal:', error);
    res.status(500).json({ message: 'Error assigning performance goal' });
  }
};

/**
 * @desc    Update Performance Goal
 * @route   PATCH /api/goals/:id
 * @access  Private
 */
const updateGoal = async (req, res) => {
  const { id } = req.params;
  const { title, description, targetDate, status, progress } = req.body;

  try {
    const goal = await Goal.findById(id).populate({
      path: 'employee',
      populate: { path: 'user' },
    });

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (req.user.role === 'Employee') {
      // Employees can only update progress of their own goals
      if (!req.employee || goal.employee._id.toString() !== req.employee._id.toString()) {
        return res.status(403).json({ message: 'Access denied: You can only update your own goals' });
      }

      if (progress !== undefined) {
        const progNum = Number(progress);
        if (isNaN(progNum) || progNum < 0 || progNum > 100) {
          return res.status(400).json({ message: 'Progress must be a number between 0 and 100' });
        }
        goal.progress = progNum;
        if (progNum === 100) {
          goal.status = 'Completed';
        } else if (progNum > 0 && goal.status === 'Not Started') {
          goal.status = 'In Progress';
        }
      }
    } else if (req.user.role === 'Manager') {
      // Managers can update everything for department members
      if (
        !req.employee ||
        !req.employee.department ||
        goal.employee.department.toString() !== req.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'Access denied: You can only update goals for your department team' });
      }

      if (title) goal.title = title;
      if (description) goal.description = description;
      if (targetDate) goal.targetDate = targetDate;
      if (status) goal.status = status;
      if (progress !== undefined) {
        const progNum = Number(progress);
        if (isNaN(progNum) || progNum < 0 || progNum > 100) {
          return res.status(400).json({ message: 'Progress must be a number between 0 and 100' });
        }
        goal.progress = progNum;
      }
    } else {
      return res.status(403).json({ message: 'Access denied: Admins have read-only access to goals' });
    }

    await goal.save();

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Goal Updated',
      resource: 'Goal',
      details: {
        goalId: id,
        title: goal.title,
        progress: goal.progress,
        status: goal.status,
      },
    });

    const populatedGoal = await Goal.findById(id)
      .populate('employee', 'firstName lastName')
      .populate('setBy', 'email')
      .populate('checkIns.author', 'email');

    res.status(200).json({
      message: 'Goal updated successfully',
      goal: populatedGoal,
    });
  } catch (error) {
    console.error('Error updating goal:', error);
    res.status(500).json({ message: 'Error updating goal' });
  }
};

/**
 * @desc    Add Goal Check-in
 * @route   POST /api/goals/:id/checkin
 * @access  Private
 */
const addGoalCheckIn = async (req, res) => {
  const { id } = req.params;
  const { note } = req.body;

  if (!note) {
    return res.status(400).json({ message: 'Check-in note text is required' });
  }

  try {
    const goal = await Goal.findById(id).populate({
      path: 'employee',
      populate: { path: 'user' },
    });

    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    let isEmployeeOwner = false;
    let isManagerOwner = false;

    if (req.user.role === 'Employee' && req.employee) {
      isEmployeeOwner = goal.employee._id.toString() === req.employee._id.toString();
    } else if (req.user.role === 'Manager' && req.employee && req.employee.department) {
      isManagerOwner = goal.employee.department.toString() === req.employee.department._id.toString();
    }

    if (!isEmployeeOwner && !isManagerOwner) {
      return res.status(403).json({ message: 'Access denied to submit check-ins on this goal' });
    }

    goal.checkIns.push({
      note,
      author: req.user._id,
      date: new Date(),
    });

    await goal.save();

    // Trigger Notification to opposite party
    let recipientId = null;
    let notificationMsg = '';

    if (isEmployeeOwner) {
      // Notify Manager who set the goal
      recipientId = goal.setBy;
      notificationMsg = `Employee ${goal.employee.firstName} ${goal.employee.lastName} posted a check-in on goal: "${goal.title}"`;
    } else if (isManagerOwner && goal.employee.user) {
      // Notify Employee
      recipientId = goal.employee.user._id;
      notificationMsg = `Manager feedback check-in posted on your goal: "${goal.title}"`;
    }

    if (recipientId && recipientId.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: recipientId,
        type: 'System',
        message: notificationMsg,
      });
    }

    const populatedGoal = await Goal.findById(id)
      .populate('employee', 'firstName lastName')
      .populate('setBy', 'email')
      .populate('checkIns.author', 'email');

    res.status(200).json({
      message: 'Check-in added successfully',
      goal: populatedGoal,
    });
  } catch (error) {
    console.error('Error adding check-in:', error);
    res.status(500).json({ message: 'Error adding check-in' });
  }
};

/**
 * @desc    Delete Performance Goal
 * @route   DELETE /api/goals/:id
 * @access  Private (Manager only)
 */
const deleteGoal = async (req, res) => {
  const { id } = req.params;

  try {
    const goal = await Goal.findById(id).populate('employee');
    if (!goal) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (req.user.role === 'Manager') {
      if (
        !req.employee ||
        !req.employee.department ||
        goal.employee.department.toString() !== req.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'You can only delete goals of your department employees' });
      }
    }

    await Goal.findByIdAndDelete(id);

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Goal Deleted',
      resource: 'Goal',
      details: {
        goalId: id,
        title: goal.title,
        employeeName: `${goal.employee.firstName} ${goal.employee.lastName}`,
      },
    });

    res.status(200).json({ message: 'Goal deleted successfully' });
  } catch (error) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ message: 'Error deleting performance goal' });
  }
};

module.exports = {
  getGoals,
  createGoal,
  updateGoal,
  addGoalCheckIn,
  deleteGoal,
};
