const Employee = require('../models/Employee');
const User = require('../models/User');
const Department = require('../models/Department');
const Position = require('../models/Position');
const AuditLog = require('../models/AuditLog');

const validateBase64Image = (photoStr) => {
  if (!photoStr) return true;
  const base64Regex = /^data:image\/(jpeg|jpg|png|webp);base64,/;
  return base64Regex.test(photoStr);
};

/**
 * @desc    Get all employees with pagination, search, status, and department filters
 * @route   GET /api/employees
 * @access  Private
 */
const getEmployees = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // 1. Scoping according to permissions middleware
    if (req.permissionScope === 'team') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json({ employees: [], totalPages: 0, currentPage: 1, totalEmployees: 0 });
      }
      query.department = req.employee.department._id;
    } else if (req.permissionScope === 'own') {
      if (!req.employee) {
        return res.status(200).json({ employees: [], totalPages: 0, currentPage: 1, totalEmployees: 0 });
      }
      query._id = req.employee._id;
    }

    // 2. Query filters
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.department) {
      query.department = req.query.department;
    }

    // 3. Text search (first name, last name, phone, email)
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search.trim(), 'i');
      
      // Find matching users first by email to support email search
      const matchedUsers = await User.find({ email: searchRegex }).select('_id');
      const userIds = matchedUsers.map(u => u._id);

      query.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { phone: searchRegex },
        { user: { $in: userIds } },
      ];
    }

    const employees = await Employee.find(query)
      .populate('user', 'email role')
      .populate('department', 'name')
      .populate('position', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalEmployees = await Employee.countDocuments(query);
    const totalPages = Math.ceil(totalEmployees / limit);

    res.status(200).json({
      employees,
      currentPage: page,
      totalPages,
      totalEmployees,
    });
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ message: 'Error fetching employee list' });
  }
};

/**
 * @desc    Get employee profile by ID
 * @route   GET /api/employees/:id
 * @access  Private
 */
const getEmployeeById = async (req, res) => {
  const { id } = req.params;
  try {
    const employee = await Employee.findById(id)
      .populate('user', 'email role')
      .populate('department', 'name')
      .populate('position', 'title');

    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Authorization checks based on scope
    if (req.permissionScope === 'own' && req.employee._id.toString() !== employee._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Cannot view other employee profiles' });
    }

    if (
      req.permissionScope === 'team' &&
      (!req.employee.department ||
        !employee.department ||
        req.employee.department._id.toString() !== employee.department._id.toString())
    ) {
      return res.status(403).json({ message: 'Forbidden: Employee is not in your department' });
    }

    res.status(200).json(employee);
  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ message: 'Error fetching employee profile' });
  }
};

/**
 * @desc    Create a new employee profile and user login
 * @route   POST /api/employees
 * @access  Private (Admin only)
 */
const createEmployee = async (req, res) => {
  const {
    email,
    password,
    role,
    firstName,
    lastName,
    phone,
    address,
    department,
    position,
    salary,
    status,
    joiningDate,
    photo,
  } = req.body;

  if (!email || !password || !firstName || !lastName || !phone || !address || salary === undefined) {
    return res.status(400).json({ message: 'Please provide all required fields' });
  }

  if (photo && !validateBase64Image(photo)) {
    return res.status(400).json({
      message: 'Invalid photo format. Only JPG, PNG, and WEBP base64 images are allowed.',
    });
  }

  try {
    // Check if email already registered
    const emailLower = email.toLowerCase().trim();
    const userExists = await User.findOne({ email: emailLower });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // 1. Create authentication credentials
    const user = await User.create({
      email: emailLower,
      password,
      role: role || 'Employee',
      isOtpEnabled: true,
    });

    // 2. Create Employee profile record
    const employee = await Employee.create({
      user: user._id,
      firstName,
      lastName,
      phone,
      address,
      department: department || null,
      position: position || null,
      salary,
      status: status || 'Active',
      joiningDate: joiningDate || Date.now(),
      photo: photo || '',
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Employee Created',
      resource: 'Employee',
      details: {
        employeeId: employee._id,
        employeeName: `${firstName} ${lastName}`,
        role: role || 'Employee',
      },
    });

    // If a position was assigned, update the position's assignedEmployees list if necessary
    // Note: Position assignedEmployees is a virtual field in our code, so it updates automatically!

    const populatedEmployee = await Employee.findById(employee._id)
      .populate('user', 'email role')
      .populate('department', 'name')
      .populate('position', 'title');

    res.status(201).json({
      message: 'Employee profile created successfully',
      employee: populatedEmployee,
    });
  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(500).json({ message: 'Error creating employee profile' });
  }
};

/**
 * @desc    Update employee profile details
 * @route   PATCH /api/employees/:id
 * @access  Private
 */
const updateEmployee = async (req, res) => {
  const { id } = req.params;

  try {
    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    if (req.body.photo && !validateBase64Image(req.body.photo)) {
      return res.status(400).json({
        message: 'Invalid photo format. Only JPG, PNG, and WEBP base64 images are allowed.',
      });
    }

    // Enforce permission scopes
    if (req.permissionScope === 'own') {
      if (req.employee._id.toString() !== employee._id.toString()) {
        return res.status(403).json({ message: 'Forbidden: Cannot edit other employee profiles' });
      }

      // Employees can only update phone, address, and photo (base64)
      const allowedUpdates = ['phone', 'address', 'photo'];
      allowedUpdates.forEach(field => {
        if (req.body[field] !== undefined) {
          employee[field] = req.body[field];
        }
      });
    } else if (req.permissionScope === 'team') {
      // Manager is updating their team members
      if (
        !req.employee.department ||
        !employee.department ||
        req.employee.department._id.toString() !== employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'Forbidden: Employee is not in your department' });
      }

      // Managers can edit phone, address, and basic details, but NOT salary, position, department, or status
      const allowedUpdates = ['firstName', 'lastName', 'phone', 'address', 'photo'];
      allowedUpdates.forEach(field => {
        if (req.body[field] !== undefined) {
          employee[field] = req.body[field];
        }
      });
    } else {
      // Admin update - can edit everything
      const fields = [
        'firstName',
        'lastName',
        'phone',
        'address',
        'department',
        'position',
        'salary',
        'status',
        'joiningDate',
        'photo',
      ];

      fields.forEach(field => {
        if (req.body[field] !== undefined) {
          employee[field] = req.body[field];
        }
      });

      // If user login role is modified
      if (req.body.role || req.body.email) {
        const user = await User.findById(employee.user);
        if (user) {
          if (req.body.role) user.role = req.body.role;
          if (req.body.email) user.email = req.body.email.toLowerCase().trim();
          await user.save();
        }
      }
    }

    await employee.save();

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Employee Updated',
      resource: 'Employee',
      details: {
        employeeId: employee._id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        updatedFields: Object.keys(req.body).filter((k) => req.body[k] !== undefined),
      },
    });

    const updatedEmployee = await Employee.findById(employee._id)
      .populate('user', 'email role')
      .populate('department', 'name')
      .populate('position', 'title');

    res.status(200).json({
      message: 'Employee profile updated successfully',
      employee: updatedEmployee,
    });
  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(500).json({ message: 'Error updating employee details' });
  }
};

/**
 * @desc    Delete employee profile and user login
 * @route   DELETE /api/employees/:id
 * @access  Private (Admin only)
 */
const deleteEmployee = async (req, res) => {
  const { id } = req.params;

  try {
    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Delete credentials
    await User.findByIdAndDelete(employee.user);

    // Delete profile
    await Employee.findByIdAndDelete(id);

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Employee Deleted',
      resource: 'Employee',
      details: {
        employeeId: id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
      },
    });

    res.status(200).json({ message: 'Employee profile and credentials deleted successfully' });
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ message: 'Error deleting employee profile' });
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
