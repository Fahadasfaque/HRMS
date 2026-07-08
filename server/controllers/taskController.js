const Task = require('../models/Task');
const Employee = require('../models/Employee');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

/**
 * @desc    Get team tasks (scoped by roles)
 * @route   GET /api/tasks
 * @access  Private
 */
const getTasks = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json([]);
      }
      const deptEmployees = await Employee.find({ department: req.employee.department._id }).select('_id');
      const empIds = deptEmployees.map((e) => e._id);
      query = { assignedTo: { $in: empIds } };
    } else if (req.user.role === 'Employee') {
      if (!req.employee) {
        return res.status(200).json([]);
      }
      query = { assignedTo: req.employee._id };
    }

    const tasks = await Task.find(query)
      .populate({
        path: 'assignedTo',
        select: 'firstName lastName department position user',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'position', select: 'title' },
          { path: 'user', select: 'email' },
        ],
      })
      .populate('assignedBy', 'email')
      .sort({ dueDate: 1 });

    res.status(200).json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ message: 'Error retrieving tasks list' });
  }
};

/**
 * @desc    Create / Assign Task
 * @route   POST /api/tasks
 * @access  Private (Manager only)
 */
const createTask = async (req, res) => {
  const { title, description, assignedTo, dueDate, priority } = req.body;

  if (!title || !description || !assignedTo || !dueDate) {
    return res.status(400).json({ message: 'Title, description, assignedTo, and dueDate are required' });
  }

  try {
    const targetEmployee = await Employee.findById(assignedTo).populate('user');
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
        return res.status(403).json({ message: 'You can only assign tasks to your department employees' });
      }
    }

    const task = await Task.create({
      title,
      description,
      assignedTo,
      assignedBy: req.user._id,
      dueDate,
      priority: priority || 'Medium',
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Task Assigned',
      resource: 'Task',
      details: {
        taskId: task._id,
        title,
        employeeName: `${targetEmployee.firstName} ${targetEmployee.lastName}`,
      },
    });

    // Notify Employee
    if (targetEmployee.user) {
      await Notification.create({
        recipient: targetEmployee.user._id,
        type: 'System',
        message: `A new task has been assigned to you: "${title}"`,
      });
    }

    const populatedTask = await Task.findById(task._id)
      .populate({
        path: 'assignedTo',
        select: 'firstName lastName',
      })
      .populate('assignedBy', 'email');

    res.status(201).json({
      message: 'Task assigned successfully',
      task: populatedTask,
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ message: 'Error assigning task' });
  }
};

/**
 * @desc    Update Task (Manager updates all fields, Employee updates status only)
 * @route   PATCH /api/tasks/:id
 * @access  Private
 */
const updateTask = async (req, res) => {
  const { id } = req.params;
  const { title, description, dueDate, status, priority, assignedTo } = req.body;

  try {
    const task = await Task.findById(id).populate({
      path: 'assignedTo',
      populate: { path: 'user' },
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isEmployee = req.user.role === 'Employee';
    const isManager = req.user.role === 'Manager';

    if (isEmployee) {
      // Employees can only update status of their own tasks
      if (!req.employee || task.assignedTo._id.toString() !== req.employee._id.toString()) {
        return res.status(403).json({ message: 'Access denied: You can only update your own tasks' });
      }

      if (status) {
        const oldStatus = task.status;
        task.status = status;

        // If marked "Done", trigger Notification to the assigner
        if (status === 'Done' && oldStatus !== 'Done') {
          await Notification.create({
            recipient: task.assignedBy,
            type: 'System',
            message: `Employee ${task.assignedTo.firstName} ${task.assignedTo.lastName} marked task as Done: "${task.title}"`,
          });
        }
      }
    } else if (isManager) {
      // Managers can update everything for department members
      if (
        !req.employee ||
        !req.employee.department ||
        task.assignedTo.department.toString() !== req.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'Access denied: You can only update tasks for your department team' });
      }

      if (title) task.title = title;
      if (description) task.description = description;
      if (dueDate) task.dueDate = dueDate;
      if (priority) task.priority = priority;
      if (assignedTo) {
        const nextEmp = await Employee.findById(assignedTo);
        if (!nextEmp || nextEmp.department.toString() !== req.employee.department._id.toString()) {
          return res.status(400).json({ message: 'Cannot assign to an employee outside your department' });
        }
        task.assignedTo = assignedTo;
      }
      if (status) task.status = status;
    } else {
      return res.status(403).json({ message: 'Access denied: Admins have read-only access to tasks' });
    }

    await task.save();

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Task Updated',
      resource: 'Task',
      details: {
        taskId: id,
        title: task.title,
        status: task.status,
      },
    });

    const populatedTask = await Task.findById(id)
      .populate('assignedTo', 'firstName lastName')
      .populate('assignedBy', 'email');

    res.status(200).json({
      message: 'Task updated successfully',
      task: populatedTask,
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ message: 'Error updating task' });
  }
};

/**
 * @desc    Delete Task
 * @route   DELETE /api/tasks/:id
 * @access  Private (Manager only)
 */
const deleteTask = async (req, res) => {
  const { id } = req.params;

  try {
    const task = await Task.findById(id).populate('assignedTo');
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (req.user.role === 'Manager') {
      if (
        !req.employee ||
        !req.employee.department ||
        task.assignedTo.department.toString() !== req.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'You can only delete tasks of your department employees' });
      }
    }

    await Task.findByIdAndDelete(id);

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Task Deleted',
      resource: 'Task',
      details: {
        taskId: id,
        title: task.title,
        employeeName: `${task.assignedTo.firstName} ${task.assignedTo.lastName}`,
      },
    });

    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ message: 'Error deleting task record' });
  }
};

module.exports = {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
};
