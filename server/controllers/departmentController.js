const Department = require('../models/Department');
const Employee = require('../models/Employee');
const Position = require('../models/Position');

/**
 * @desc    Get all departments with dynamic employee counts
 * @route   GET /api/departments
 * @access  Private
 */
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find()
      .populate({
        path: 'head',
        select: 'firstName lastName photo phone address status',
      })
      .sort({ name: 1 });

    // Compute employee counts dynamically
    const departmentsWithCounts = await Promise.all(
      departments.map(async (dept) => {
        const count = await Employee.countDocuments({
          department: dept._id,
          status: 'Active', // Only count active employees
        });
        return {
          ...dept.toObject(),
          employeeCount: count,
        };
      })
    );

    res.status(200).json(departmentsWithCounts);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ message: 'Error fetching departments list' });
  }
};

/**
 * @desc    Get department by ID
 * @route   GET /api/departments/:id
 * @access  Private
 */
const getDepartmentById = async (req, res) => {
  const { id } = req.params;
  try {
    const department = await Department.findById(id).populate({
      path: 'head',
      select: 'firstName lastName photo status',
    });

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const employeeCount = await Employee.countDocuments({
      department: department._id,
      status: 'Active',
    });

    res.status(200).json({
      ...department.toObject(),
      employeeCount,
    });
  } catch (error) {
    console.error('Error fetching department:', error);
    res.status(500).json({ message: 'Error fetching department details' });
  }
};

/**
 * @desc    Create a new department
 * @route   POST /api/departments
 * @access  Private (Admin only)
 */
const createDepartment = async (req, res) => {
  const { name, head } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Department name is required' });
  }

  try {
    const nameTrimmed = name.trim();
    const departmentExists = await Department.findOne({
      name: { $regex: new RegExp(`^${nameTrimmed}$`, 'i') },
    });

    if (departmentExists) {
      return res.status(400).json({ message: 'Department name already exists' });
    }

    // Validate head employee if specified
    if (head) {
      const employee = await Employee.findById(head);
      if (!employee) {
        return res.status(400).json({ message: 'Selected Head of Department does not exist' });
      }
    }

    const department = await Department.create({
      name: nameTrimmed,
      head: head || null,
    });

    const populatedDept = await Department.findById(department._id).populate({
      path: 'head',
      select: 'firstName lastName photo status',
    });

    res.status(201).json({
      message: 'Department created successfully',
      department: {
        ...populatedDept.toObject(),
        employeeCount: 0,
      },
    });
  } catch (error) {
    console.error('Error creating department:', error);
    res.status(500).json({ message: 'Error creating department' });
  }
};

/**
 * @desc    Update a department
 * @route   PATCH /api/departments/:id
 * @access  Private (Admin only)
 */
const updateDepartment = async (req, res) => {
  const { id } = req.params;
  const { name, head } = req.body;

  try {
    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    if (name) {
      const nameTrimmed = name.trim();
      const departmentExists = await Department.findOne({
        name: { $regex: new RegExp(`^${nameTrimmed}$`, 'i') },
        _id: { $ne: id },
      });

      if (departmentExists) {
        return res.status(400).json({ message: 'Another department with this name already exists' });
      }
      department.name = nameTrimmed;
    }

    if (head !== undefined) {
      if (head) {
        const employee = await Employee.findById(head);
        if (!employee) {
          return res.status(400).json({ message: 'Selected Head of Department does not exist' });
        }
        department.head = head;
      } else {
        department.head = null;
      }
    }

    await department.save();

    const populatedDept = await Department.findById(department._id).populate({
      path: 'head',
      select: 'firstName lastName photo status',
    });

    const employeeCount = await Employee.countDocuments({
      department: department._id,
      status: 'Active',
    });

    res.status(200).json({
      message: 'Department updated successfully',
      department: {
        ...populatedDept.toObject(),
        employeeCount,
      },
    });
  } catch (error) {
    console.error('Error updating department:', error);
    res.status(500).json({ message: 'Error updating department' });
  }
};

/**
 * @desc    Delete department & cascade changes
 * @route   DELETE /api/departments/:id
 * @access  Private (Admin only)
 */
const deleteDepartment = async (req, res) => {
  const { id } = req.params;

  try {
    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // Cascade Updates:
    // 1. Remove department reference from Employees
    await Employee.updateMany({ department: id }, { department: null, position: null });

    // 2. Delete all Positions associated with this department
    await Position.deleteMany({ department: id });

    // 3. Delete the department itself
    await Department.findByIdAndDelete(id);

    res.status(200).json({ message: 'Department deleted successfully. Staff and positions unassigned.' });
  } catch (error) {
    console.error('Error deleting department:', error);
    res.status(500).json({ message: 'Error deleting department' });
  }
};

module.exports = {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
