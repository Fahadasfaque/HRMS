const Document = require('../models/Document');
const Employee = require('../models/Employee');
const AuditLog = require('../models/AuditLog');

/**
 * @desc    Get documents list (scoped by permissions)
 * @route   GET /api/documents
 * @access  Private
 */
const getDocuments = async (req, res) => {
  try {
    let query = {};

    if (req.permissionScope === 'team') {
      if (!req.employee || !req.employee.department) {
        // Fallback: only see company-wide documents
        query = { employee: null };
      } else {
        const teamEmployees = await Employee.find({ department: req.employee.department._id }).select('_id');
        const teamIds = teamEmployees.map((e) => e._id);
        query = {
          $or: [
            { employee: { $in: teamIds } },
            { employee: null },
          ],
        };
      }
    } else if (req.permissionScope === 'own') {
      if (!req.employee) {
        query = { employee: null };
      } else {
        query = {
          $or: [
            { employee: req.employee._id },
            { employee: null },
          ],
        };
      }
    }

    const documents = await Document.find(query)
      .populate({
        path: 'employee',
        select: 'firstName lastName department position',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'position', select: 'title' },
        ],
      })
      .populate('uploadedBy', 'email')
      .sort({ createdAt: -1 });

    res.status(200).json(documents);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ message: 'Error retrieving documents list' });
  }
};

/**
 * @desc    Upload / Create document
 * @route   POST /api/documents
 * @access  Private (Admin only)
 */
const uploadDocument = async (req, res) => {
  const { employeeId, title, fileUrl, category } = req.body;

  if (!title || !fileUrl || !category) {
    return res.status(400).json({ message: 'Title, fileUrl, and category are required' });
  }

  try {
    let targetEmployee = null;
    if (employeeId) {
      targetEmployee = await Employee.findById(employeeId);
      if (!targetEmployee) {
        return res.status(404).json({ message: 'Target employee not found' });
      }
    }

    const doc = await Document.create({
      employee: employeeId || null,
      title,
      fileUrl,
      category,
      uploadedBy: req.user._id,
    });

    const populatedDoc = await Document.findById(doc._id).populate(
      'employee',
      'firstName lastName'
    );

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Document Uploaded',
      resource: 'Document',
      details: {
        documentId: doc._id,
        title,
        category,
        employeeName: targetEmployee ? `${targetEmployee.firstName} ${targetEmployee.lastName}` : 'Company-Wide',
      },
    });

    res.status(201).json({
      message: 'Document uploaded successfully',
      document: populatedDoc,
    });
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ message: 'Error saving document' });
  }
};

/**
 * @desc    Delete document
 * @route   DELETE /api/documents/:id
 * @access  Private (Admin only)
 */
const deleteDocument = async (req, res) => {
  const { id } = req.params;

  try {
    const doc = await Document.findById(id).populate('employee', 'firstName lastName');
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    await Document.findByIdAndDelete(id);

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Document Deleted',
      resource: 'Document',
      details: {
        documentId: id,
        title: doc.title,
        category: doc.category,
        employeeName: doc.employee ? `${doc.employee.firstName} ${doc.employee.lastName}` : 'Company-Wide',
      },
    });

    res.status(200).json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ message: 'Error deleting document' });
  }
};

module.exports = {
  getDocuments,
  uploadDocument,
  deleteDocument,
};
