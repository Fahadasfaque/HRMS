const Position = require('../models/Position');
const Employee = require('../models/Employee');

/**
 * @desc    Get all positions with populated department details and virtual assigned employees
 * @route   GET /api/positions
 * @access  Private
 */
const getPositions = async (req, res) => {
  try {
    const query = {};
    
    // Filter positions by department if manager requests them and is department-locked
    if (req.permissionScope === 'team' && req.employee && req.employee.department) {
      query.department = req.employee.department._id;
    }

    const positions = await Position.find(query)
      .populate('department', 'name')
      .populate({
        path: 'assignedEmployees',
        select: 'firstName lastName photo status phone email',
      })
      .sort({ title: 1 });

    res.status(200).json(positions);
  } catch (error) {
    console.error('Error fetching positions:', error);
    res.status(500).json({ message: 'Error fetching positions list' });
  }
};

/**
 * @desc    Get position by ID
 * @route   GET /api/positions/:id
 * @access  Private
 */
const getPositionById = async (req, res) => {
  const { id } = req.params;
  try {
    const position = await Position.findById(id)
      .populate('department', 'name')
      .populate({
        path: 'assignedEmployees',
        select: 'firstName lastName photo status phone email',
      });

    if (!position) {
      return res.status(404).json({ message: 'Position not found' });
    }

    res.status(200).json(position);
  } catch (error) {
    console.error('Error fetching position:', error);
    res.status(500).json({ message: 'Error fetching position details' });
  }
};

/**
 * @desc    Create a new position
 * @route   POST /api/positions
 * @access  Private (Admin only)
 */
const createPosition = async (req, res) => {
  const { title, department } = req.body;

  if (!title || !department) {
    return res.status(400).json({ message: 'Title and department are required' });
  }

  try {
    // Check if title already exists in same department
    const positionExists = await Position.findOne({
      title: { $regex: new RegExp(`^${title.trim()}$`, 'i') },
      department,
    });

    if (positionExists) {
      return res.status(400).json({ message: 'Position title already exists in this department' });
    }

    const position = await Position.create({
      title: title.trim(),
      department,
    });

    const populatedPosition = await Position.findById(position._id)
      .populate('department', 'name')
      .populate('assignedEmployees');

    res.status(201).json({
      message: 'Position created successfully',
      position: populatedPosition,
    });
  } catch (error) {
    console.error('Error creating position:', error);
    res.status(500).json({ message: 'Error creating position' });
  }
};

/**
 * @desc    Update a position
 * @route   PATCH /api/positions/:id
 * @access  Private (Admin only)
 */
const updatePosition = async (req, res) => {
  const { id } = req.params;
  const { title, department } = req.body;

  try {
    const position = await Position.findById(id);
    if (!position) {
      return res.status(404).json({ message: 'Position not found' });
    }

    if (title) {
      const titleTrimmed = title.trim();
      const checkDept = department || position.department;
      
      const positionExists = await Position.findOne({
        title: { $regex: new RegExp(`^${titleTrimmed}$`, 'i') },
        department: checkDept,
        _id: { $ne: id },
      });

      if (positionExists) {
        return res.status(400).json({ message: 'Another position with this title already exists in this department' });
      }
      position.title = titleTrimmed;
    }

    if (department) {
      position.department = department;
    }

    await position.save();

    const populatedPosition = await Position.findById(position._id)
      .populate('department', 'name')
      .populate({
        path: 'assignedEmployees',
        select: 'firstName lastName photo status',
      });

    res.status(200).json({
      message: 'Position updated successfully',
      position: populatedPosition,
    });
  } catch (error) {
    console.error('Error updating position:', error);
    res.status(500).json({ message: 'Error updating position' });
  }
};

/**
 * @desc    Delete a position and unassign employees
 * @route   DELETE /api/positions/:id
 * @access  Private (Admin only)
 */
const deletePosition = async (req, res) => {
  const { id } = req.params;

  try {
    const position = await Position.findById(id);
    if (!position) {
      return res.status(404).json({ message: 'Position not found' });
    }

    // Cascade Updates:
    // Reset position references to null in Employees
    await Employee.updateMany({ position: id }, { position: null });

    // Delete Position
    await Position.findByIdAndDelete(id);

    res.status(200).json({ message: 'Position deleted successfully. Employees unassigned.' });
  } catch (error) {
    console.error('Error deleting position:', error);
    res.status(500).json({ message: 'Error deleting position' });
  }
};

/**
 * @desc    Assign an employee to a position
 * @route   PATCH /api/positions/:id/assign
 * @access  Private (Admin only)
 */
const assignEmployee = async (req, res) => {
  const { id } = req.params; // Position ID
  const { employeeId } = req.body; // Employee ID

  if (!employeeId) {
    return res.status(400).json({ message: 'Employee ID is required' });
  }

  try {
    const position = await Position.findById(id);
    if (!position) {
      return res.status(404).json({ message: 'Position not found' });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee profile not found' });
    }

    // Set employee's position and department (to match position's department)
    employee.position = position._id;
    employee.department = position.department;
    await employee.save();

    res.status(200).json({
      message: `Successfully assigned ${employee.firstName} ${employee.lastName} to ${position.title}`,
    });
  } catch (error) {
    console.error('Error assigning employee to position:', error);
    res.status(500).json({ message: 'Error assigning employee to position' });
  }
};

module.exports = {
  getPositions,
  getPositionById,
  createPosition,
  updatePosition,
  deletePosition,
  assignEmployee,
};
