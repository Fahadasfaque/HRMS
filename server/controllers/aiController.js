const Leave = require('../models/Leave');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Department = require('../models/Department');
const { getHRAssistantResponse, getWeeklyAttendanceSummary } = require('../services/ai');

// Helper to calculate leave balances
const getLeaveBalancesForAI = async (employeeId) => {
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
    Sick: 10 - used.Sick,
    Casual: 12 - used.Casual,
    Earned: 15 - used.Earned,
  };
};

/**
 * @desc    Chat with the AI HR Assistant
 * @route   POST /api/ai/assistant
 * @access  Private (Any authenticated employee/role)
 */
const chatWithAssistant = async (req, res) => {
  const { message, history } = req.body;
  if (!message) {
    return res.status(400).json({ message: 'Message is required' });
  }

  try {
    let employeeContext = {
      fullName: 'System User',
      departmentName: 'N/A',
      positionTitle: 'N/A',
      leaveBalances: { Sick: 10, Casual: 12, Earned: 15 },
      joiningDate: 'N/A',
      managerName: 'HR Head',
    };

    if (req.employee) {
      const balances = await getLeaveBalancesForAI(req.employee._id);
      
      // Get manager/head name of their department
      let managerName = 'HR Department';
      if (req.employee.department && req.employee.department.head) {
        const headEmployee = await Employee.findById(req.employee.department.head);
        if (headEmployee) {
          managerName = `${headEmployee.firstName} ${headEmployee.lastName}`;
        }
      }

      employeeContext = {
        firstName: req.employee.firstName,
        fullName: `${req.employee.firstName} ${req.employee.lastName}`,
        departmentName: req.employee.department ? req.employee.department.name : 'Unassigned',
        positionTitle: req.employee.position ? req.employee.position.title : 'Unassigned',
        leaveBalances: balances,
        joiningDate: req.employee.joiningDate ? new Date(req.employee.joiningDate).toLocaleDateString('en-IN') : 'N/A',
        managerName,
      };
    }

    const reply = await getHRAssistantResponse(message, employeeContext, history || []);
    res.status(200).json({ reply });
  } catch (error) {
    console.error('Error in chatWithAssistant:', error);
    res.status(500).json({ message: 'Error processing assistant query' });
  }
};

/**
 * @desc    Get AI Attendance bulletin summary for Dashboard
 * @route   GET /api/ai/attendance-bulletin
 * @access  Private (Admin/Manager only)
 */
const getAttendanceBulletin = async (req, res) => {
  try {
    let departmentName = 'All Company';
    let employeeQuery = {};

    // Manager scoping
    if (req.user.role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json({ summary: 'No department assigned. Unable to analyze attendance.' });
      }
      departmentName = req.employee.department.name;
      employeeQuery.department = req.employee.department._id;
    }

    // Find employees in scope
    const employees = await Employee.find(employeeQuery).select('_id');
    const employeeIds = employees.map((e) => e._id);

    // Calculate dates for past 7 days
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    const formattedStartDate = sevenDaysAgo.toISOString().split('T')[0];
    const formattedEndDate = today.toISOString().split('T')[0];

    // Query attendance records for the past 7 days
    const records = await Attendance.find({
      employee: { $in: employeeIds },
      date: { $gte: formattedStartDate, $lte: formattedEndDate },
    });

    // Compile aggregates
    const stats = {
      totalEmployees: employees.length,
      totalPresent: records.filter((r) => r.status === 'Present').length,
      totalLate: records.filter((r) => r.status === 'Late').length,
      totalAbsent: records.filter((r) => r.status === 'Absent').length,
    };

    const summary = await getWeeklyAttendanceSummary(departmentName, stats);
    res.status(200).json({ summary });
  } catch (error) {
    console.error('Error in getAttendanceBulletin:', error);
    res.status(500).json({ message: 'Error generating weekly attendance analysis' });
  }
};

module.exports = {
  chatWithAssistant,
  getAttendanceBulletin,
};
