const Policy = require('../models/Policy');
const PolicyAcknowledgment = require('../models/PolicyAcknowledgment');
const Employee = require('../models/Employee');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

/**
 * @desc    Get all policies (optionally marked with acknowledgment status for logged-in employee)
 * @route   GET /api/policies
 * @access  Private
 */
const getPolicies = async (req, res) => {
  try {
    const policies = await Policy.find({})
      .populate('publishedBy', 'email')
      .sort({ createdAt: -1 });

    let ackPolicyIds = [];
    if (req.employee) {
      const acks = await PolicyAcknowledgment.find({ employee: req.employee._id }).select('policy');
      ackPolicyIds = acks.map((a) => a.policy.toString());
    }

    const policiesWithStatus = policies.map((p) => ({
      ...p.toObject(),
      acknowledged: ackPolicyIds.includes(p._id.toString()),
    }));

    res.status(200).json(policiesWithStatus);
  } catch (error) {
    console.error('Error fetching policies:', error);
    res.status(500).json({ message: 'Error retrieving policies list' });
  }
};

/**
 * @desc    Create / Publish policy
 * @route   POST /api/policies
 * @access  Private (Admin only)
 */
const createPolicy = async (req, res) => {
  const { title, content, requiresAcknowledgment } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }

  try {
    const policy = await Policy.create({
      title,
      content,
      publishedBy: req.user._id,
      requiresAcknowledgment: requiresAcknowledgment || false,
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Policy Published',
      resource: 'Policy',
      details: {
        policyId: policy._id,
        title,
        requiresAcknowledgment,
      },
    });

    // If acknowledgment is required, dispatch Notification to all active employees
    if (policy.requiresAcknowledgment) {
      const activeEmployees = await Employee.find({ status: 'Active' }).populate('user');
      const notifications = activeEmployees
        .filter((emp) => emp.user && emp.user._id)
        .map((emp) => ({
          recipient: emp.user._id,
          type: 'System',
          message: `New compliance policy published: "${title}". Your acknowledgment is required.`,
        }));

      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }

    res.status(201).json({
      message: 'Policy published successfully',
      policy,
    });
  } catch (error) {
    console.error('Error creating policy:', error);
    res.status(500).json({ message: 'Error publishing compliance policy' });
  }
};

/**
 * @desc    Acknowledge policy
 * @route   POST /api/policies/:id/acknowledge
 * @access  Private (Employee only)
 */
const acknowledgePolicy = async (req, res) => {
  const { id } = req.params;

  if (!req.employee) {
    return res.status(400).json({ message: 'Employee profile required to acknowledge policies' });
  }

  try {
    const policy = await Policy.findById(id);
    if (!policy) {
      return res.status(404).json({ message: 'Policy not found' });
    }

    const existingAck = await PolicyAcknowledgment.findOne({
      policy: id,
      employee: req.employee._id,
    });

    if (existingAck) {
      return res.status(400).json({ message: 'You have already acknowledged this policy' });
    }

    await PolicyAcknowledgment.create({
      policy: id,
      employee: req.employee._id,
    });

    res.status(200).json({ message: 'Policy acknowledged successfully' });
  } catch (error) {
    console.error('Error acknowledging policy:', error);
    res.status(500).json({ message: 'Error processing policy acknowledgment' });
  }
};

/**
 * @desc    Get policy compliance / acknowledgment tracker
 * @route   GET /api/policies/:id/acknowledgment-status
 * @access  Private (Admin / Manager only)
 */
const getComplianceTracker = async (req, res) => {
  const { id } = req.params;

  try {
    const policy = await Policy.findById(id);
    if (!policy) {
      return res.status(404).json({ message: 'Policy not found' });
    }

    // Scoping query: Managers only track direct reports (or direct reports in their own department)
    let employeeQuery = { status: 'Active' };
    if (req.permissionScope === 'team') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json({ policy, complianceList: [] });
      }
      employeeQuery.department = req.employee.department._id;
    }

    const employees = await Employee.find(employeeQuery)
      .populate('user', 'email')
      .populate('department', 'name')
      .populate('position', 'title');

    const acknowledgments = await PolicyAcknowledgment.find({ policy: id });
    const acknowledgedEmployeeIds = acknowledgments.map((a) => a.employee.toString());

    const complianceList = employees.map((emp) => {
      const ack = acknowledgments.find((a) => a.employee.toString() === emp._id.toString());
      return {
        employeeId: emp._id.toString(),
        fullName: `${emp.firstName} ${emp.lastName}`,
        email: emp.user ? emp.user.email : 'N/A',
        department: emp.department ? emp.department.name : 'N/A',
        position: emp.position ? emp.position.title : 'N/A',
        acknowledged: acknowledgedEmployeeIds.includes(emp._id.toString()),
        acknowledgedAt: ack ? ack.acknowledgedAt : null,
      };
    });

    res.status(200).json({
      policy,
      complianceList,
    });
  } catch (error) {
    console.error('Error compiling compliance list:', error);
    res.status(500).json({ message: 'Error retrieving compliance tracker status' });
  }
};

module.exports = {
  getPolicies,
  createPolicy,
  acknowledgePolicy,
  getComplianceTracker,
};
