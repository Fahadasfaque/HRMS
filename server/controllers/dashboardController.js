const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Position = require('../models/Position');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');

/**
 * @desc    Get dashboard statistics based on role permissions
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
const getStats = async (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  try {
    const role = req.user.role;

    // ==========================================
    // 1. ADMIN DASHBOARD STATS (GLOBAL)
    // ==========================================
    if (role === 'Admin') {
      const totalEmployees = await Employee.countDocuments({ status: 'Active' });
      const totalDepartments = await Department.countDocuments({});
      const totalPositions = await Position.countDocuments({});

      // Present Today
      const presentToday = await Attendance.countDocuments({
        date: todayStr,
        status: { $in: ['Present', 'Late'] },
      });

      // On Leave Today
      const onLeaveToday = await Leave.countDocuments({
        status: 'Approved',
        startDate: { $lte: today },
        endDate: { $gte: today },
      });

      // Calculate Hiring Trend (Past 6 Months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(today.getMonth() - 5);
      sixMonthsAgo.setDate(1);

      const employees = await Employee.find({
        status: 'Active',
        joiningDate: { $gte: sixMonthsAgo },
      }).select('joiningDate');

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const hiringTrend = Array.from({ length: 6 }).map((_, index) => {
        const d = new Date();
        d.setMonth(today.getMonth() - (5 - index));
        const monthNum = d.getMonth();
        const yearNum = d.getFullYear();
        
        const count = employees.filter((emp) => {
          const empDate = new Date(emp.joiningDate);
          return empDate.getMonth() === monthNum && empDate.getFullYear() === yearNum;
        }).length;

        return {
          month: `${monthNames[monthNum]} ${yearNum}`,
          count,
        };
      });

      // Department Mix
      const departments = await Department.find({});
      const departmentMix = await Promise.all(
        departments.map(async (dept) => {
          const count = await Employee.countDocuments({ department: dept._id, status: 'Active' });
          return {
            name: dept.name,
            value: count,
          };
        })
      );

      // Attendance Trend (Past 7 Days)
      const attendanceTrend = await Promise.all(
        Array.from({ length: 7 }).map(async (_, index) => {
          const d = new Date();
          d.setDate(today.getDate() - (6 - index));
          const dateStr = d.toISOString().split('T')[0];

          const presentCount = await Attendance.countDocuments({
            date: dateStr,
            status: { $in: ['Present', 'Late'] },
          });

          return {
            date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            'On-Time': await Attendance.countDocuments({ date: dateStr, status: 'Present' }),
            Late: await Attendance.countDocuments({ date: dateStr, status: 'Late' }),
            Present: presentCount,
          };
        })
      );

      return res.status(200).json({
        role,
        cards: {
          totalEmployees,
          totalDepartments,
          totalPositions,
          presentToday,
          onLeaveToday,
        },
        charts: {
          hiringTrend,
          departmentMix,
          attendanceTrend,
        },
      });
    }

    // ==========================================
    // 2. MANAGER DASHBOARD STATS (DEPARTMENT SCOPED)
    // ==========================================
    if (role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json({
          role,
          cards: { totalEmployees: 0, presentToday: 0, onLeaveToday: 0, pendingLeaves: 0 },
          charts: { attendanceTrend: [] },
        });
      }

      const deptId = req.employee.department._id;
      const deptName = req.employee.department.name;

      const teamEmployees = await Employee.find({ department: deptId, status: 'Active' }).select('_id');
      const teamIds = teamEmployees.map((e) => e._id);

      const totalEmployees = teamEmployees.length;

      // Present Today
      const presentToday = await Attendance.countDocuments({
        employee: { $in: teamIds },
        date: todayStr,
        status: { $in: ['Present', 'Late'] },
      });

      // On Leave Today
      const onLeaveToday = await Leave.countDocuments({
        employee: { $in: teamIds },
        status: 'Approved',
        startDate: { $lte: today },
        endDate: { $gte: today },
      });

      // Pending Leaves
      const pendingLeaves = await Leave.countDocuments({
        employee: { $in: teamIds },
        status: 'Pending',
      });

      // Attendance Trend (Past 7 Days for Team)
      const attendanceTrend = await Promise.all(
        Array.from({ length: 7 }).map(async (_, index) => {
          const d = new Date();
          d.setDate(today.getDate() - (6 - index));
          const dateStr = d.toISOString().split('T')[0];

          return {
            date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            'On-Time': await Attendance.countDocuments({ employee: { $in: teamIds }, date: dateStr, status: 'Present' }),
            Late: await Attendance.countDocuments({ employee: { $in: teamIds }, date: dateStr, status: 'Late' }),
          };
        })
      );

      return res.status(200).json({
        role,
        departmentName: deptName,
        cards: {
          totalEmployees,
          presentToday,
          onLeaveToday,
          pendingLeaves,
        },
        charts: {
          attendanceTrend,
        },
      });
    }

    // ==========================================
    // 3. EMPLOYEE DASHBOARD STATS (SELF-SERVICE)
    // ==========================================
    if (role === 'Employee') {
      if (!req.employee) {
        return res.status(400).json({ message: 'Employee profile not found' });
      }

      const empId = req.employee._id;

      // Total presents/lates this month
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const startOfMonthStr = startOfMonth.toISOString().split('T')[0];

      const checkIns = await Attendance.find({
        employee: empId,
        date: { $gte: startOfMonthStr },
      });

      const presentDays = checkIns.filter(c => c.status === 'Present').length;
      const lateDays = checkIns.filter(c => c.status === 'Late').length;

      const leaveDays = await Leave.find({
        employee: empId,
        status: 'Approved',
        startDate: { $gte: startOfMonth },
      });
      const totalLeaveDays = leaveDays.reduce((acc, curr) => acc + curr.totalDays, 0);

      // Remaining leave balances
      const leaveRecords = await Leave.find({
        employee: empId,
        status: { $in: ['Approved', 'Pending'] },
      });
      const used = { Sick: 0, Casual: 0, Earned: 0 };
      leaveRecords.forEach((l) => {
        if (used[l.leaveType] !== undefined) {
          used[l.leaveType] += l.totalDays;
        }
      });
      const leaveBalances = {
        Sick: Math.max(0, 10 - used.Sick),
        Casual: Math.max(0, 12 - used.Casual),
        Earned: Math.max(0, 15 - used.Earned),
      };

      // Recent 5 attendance logs
      const recentAttendance = await Attendance.find({ employee: empId })
        .sort({ date: -1 })
        .limit(5);

      // Recent 5 leave requests
      const recentLeaves = await Leave.find({ employee: empId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('reviewedBy', 'firstName lastName');

      return res.status(200).json({
        role,
        cards: {
          presentDays,
          lateDays,
          totalLeaveDays,
          leaveBalances,
        },
        recentAttendance,
        recentLeaves,
      });
    }

    res.status(400).json({ message: 'Unknown User Role' });
  } catch (error) {
    console.error('Error fetching dashboard statistics:', error);
    res.status(500).json({ message: 'Error retrieving statistics' });
  }
};

module.exports = { getStats };
