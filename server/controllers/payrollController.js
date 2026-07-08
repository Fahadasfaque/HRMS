const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { generatePayslipPdf } = require('../services/pdf');
const { sendPayslipEmail } = require('../services/email');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

/**
 * @desc    Generate monthly payroll for an employee
 * @route   POST /api/payroll
 * @access  Private (Admin only)
 */
const generatePayroll = async (req, res) => {
  const { employeeId, month, year, allowances, deductions } = req.body;

  if (!employeeId || !month || !year) {
    return res.status(400).json({ message: 'Employee ID, month, and year are required' });
  }

  try {
    // Check if employee exists
    const employee = await Employee.findById(employeeId)
      .populate('user', 'email')
      .populate('department')
      .populate('position');
      
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Check if payroll already generated for this month/year
    const existingPayroll = await Payroll.findOne({
      employee: employeeId,
      month,
      year,
    });

    if (existingPayroll) {
      return res.status(400).json({
        message: `Payroll already generated for this employee for ${month}/${year}`,
      });
    }

    const basicSalary = employee.salary;

    // Calculate total allowances
    let totalAllowances = 0;
    const itemizedAllowances = allowances || [];
    itemizedAllowances.forEach((a) => {
      totalAllowances += Number(a.amount || 0);
    });

    // Calculate total deductions
    let totalDeductions = 0;
    const itemizedDeductions = deductions || [];
    itemizedDeductions.forEach((d) => {
      totalDeductions += Number(d.amount || 0);
    });

    // Net Salary
    const netSalary = Math.max(0, basicSalary + totalAllowances - totalDeductions);

    // Create payroll record
    const payroll = await Payroll.create({
      employee: employeeId,
      month,
      year,
      basicSalary,
      allowances: itemizedAllowances,
      deductions: itemizedDeductions,
      netSalary,
      status: 'Paid', // Mark as Paid on generation
      paidAt: new Date(),
    });

    // Create In-App Notification
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthName = monthNames[month - 1];
    await Notification.create({
      recipient: employee.user._id,
      type: 'Payroll',
      message: `Your salary payslip for ${monthName} ${year} has been generated and disbursed.`,
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Payroll Generated',
      resource: 'Payroll',
      details: {
        payrollId: payroll._id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        month,
        year,
        netSalary,
      },
    });

    // Generate PDF Buffer
    const pdfBuffer = await generatePayslipPdf(payroll, employee);

    // Email payslip to employee (asynchronously, won't block response)
    let emailSent = false;
    if (employee.user && employee.user.email) {
      try {
        const employeeName = `${employee.firstName} ${employee.lastName}`;
        await sendPayslipEmail(employee.user.email, employeeName, payroll, pdfBuffer);
        emailSent = true;
      } catch (err) {
        console.error('Error mailing payslip PDF:', err.message);
      }
    }

    // Update email status
    if (emailSent) {
      payroll.emailSent = true;
      await payroll.save();
    }

    const populatedPayroll = await Payroll.findById(payroll._id).populate({
      path: 'employee',
      select: 'firstName lastName photo department position',
      populate: [
        { path: 'department', select: 'name' },
        { path: 'position', select: 'title' },
      ],
    });

    res.status(201).json({
      message: 'Payroll generated and payslip emailed successfully',
      payroll: populatedPayroll,
    });
  } catch (error) {
    console.error('Error generating payroll:', error);
    res.status(500).json({ message: 'Error generating payroll statement' });
  }
};

/**
 * @desc    Get all payroll logs (Scoped and Filtered)
 * @route   GET /api/payroll
 * @access  Private
 */
const getPayrolls = async (req, res) => {
  const { month, year, employeeId } = req.query;

  try {
    const query = {};

    // Scoping permissions
    if (req.permissionScope === 'team') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json([]);
      }
      const teamEmployees = await Employee.find({ department: req.employee.department._id }).select('_id');
      const teamIds = teamEmployees.map(e => e._id);
      query.employee = { $in: teamIds };
    } else if (req.permissionScope === 'own') {
      if (!req.employee) {
        return res.status(200).json([]);
      }
      query.employee = req.employee._id;
    }

    // Apply filters
    if (month) query.month = parseInt(month, 10);
    if (year) query.year = parseInt(year, 10);
    
    if (employeeId && req.permissionScope !== 'own') {
      query.employee = employeeId;
    }

    const payrolls = await Payroll.find(query)
      .populate({
        path: 'employee',
        select: 'firstName lastName photo department position',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'position', select: 'title' },
        ],
      })
      .sort({ year: -1, month: -1 });

    res.status(200).json(payrolls);
  } catch (error) {
    console.error('Error fetching payrolls:', error);
    res.status(500).json({ message: 'Error retrieving payroll list' });
  }
};

/**
 * @desc    Get detailed payroll record by ID
 * @route   GET /api/payroll/:id
 * @access  Private
 */
const getPayrollById = async (req, res) => {
  const { id } = req.params;

  try {
    const payroll = await Payroll.findById(id).populate({
      path: 'employee',
      populate: [
        { path: 'department', select: 'name' },
        { path: 'position', select: 'title' },
      ],
    });

    if (!payroll) {
      return res.status(404).json({ message: 'Payroll record not found' });
    }

    // Verify scopes
    if (req.permissionScope === 'own' && payroll.employee._id.toString() !== req.employee._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Cannot view other employee statements' });
    }

    if (req.permissionScope === 'team') {
      if (
        !req.employee.department ||
        !payroll.employee.department ||
        req.employee.department._id.toString() !== payroll.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'Forbidden: Employee belongs to another department' });
      }
    }

    res.status(200).json(payroll);
  } catch (error) {
    console.error('Error fetching payroll details:', error);
    res.status(500).json({ message: 'Error retrieving statement details' });
  }
};

/**
 * @desc    Generate and download Payslip PDF directly
 * @route   GET /api/payroll/:id/download
 * @access  Private
 */
const downloadPayslip = async (req, res) => {
  const { id } = req.params;

  try {
    const payroll = await Payroll.findById(id);
    if (!payroll) {
      return res.status(404).json({ message: 'Payroll record not found' });
    }

    const employee = await Employee.findById(payroll.employee)
      .populate('department')
      .populate('position');

    if (!employee) {
      return res.status(404).json({ message: 'Associated employee profile not found' });
    }

    // Verify scopes
    if (req.permissionScope === 'own' && employee._id.toString() !== req.employee._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Cannot download other employee payslips' });
    }

    if (req.permissionScope === 'team') {
      if (
        !req.employee.department ||
        !employee.department ||
        req.employee.department._id.toString() !== employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'Forbidden: Employee belongs to another department' });
      }
    }

    // Generate PDF
    const pdfBuffer = await generatePayslipPdf(payroll, employee);

    // Month name for file naming
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthName = monthNames[payroll.month - 1];
    const empName = `${employee.firstName}_${employee.lastName}`.replace(/\s+/g, '_');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Payslip_${empName}_${monthName}_${payroll.year}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error downloading payslip:', error);
    res.status(500).json({ message: 'Error generating payslip download' });
  }
};

module.exports = {
  generatePayroll,
  getPayrolls,
  getPayrollById,
  downloadPayslip,
};
