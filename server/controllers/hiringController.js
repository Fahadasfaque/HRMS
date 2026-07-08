const JobPosting = require('../models/JobPosting');
const Candidate = require('../models/Candidate');
const Employee = require('../models/Employee');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

/**
 * @desc    Get job postings
 * @route   GET /api/hiring/jobs
 * @access  Private
 */
const getJobs = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json([]);
      }
      query = { department: req.employee.department._id };
    }

    const jobs = await JobPosting.find(query)
      .populate('department', 'name')
      .populate('postedBy', 'email')
      .sort({ createdAt: -1 });

    res.status(200).json(jobs);
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ message: 'Error retrieving job postings list' });
  }
};

/**
 * @desc    Create job posting
 * @route   POST /api/hiring/jobs
 * @access  Private (Admin only)
 */
const createJob = async (req, res) => {
  const { title, departmentId, description, status } = req.body;

  if (!title || !departmentId || !description) {
    return res.status(400).json({ message: 'Title, departmentId, and description are required' });
  }

  try {
    const job = await JobPosting.create({
      title,
      department: departmentId,
      description,
      status: status || 'Open',
      postedBy: req.user._id,
    });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Job Posting Created',
      resource: 'JobPosting',
      details: {
        jobId: job._id,
        title,
      },
    });

    const populatedJob = await JobPosting.findById(job._id)
      .populate('department', 'name')
      .populate('postedBy', 'email');

    res.status(201).json({
      message: 'Job posting created successfully',
      job: populatedJob,
    });
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ message: 'Error creating job posting' });
  }
};

/**
 * @desc    Delete job posting
 * @route   DELETE /api/hiring/jobs/:id
 * @access  Private (Admin only)
 */
const deleteJob = async (req, res) => {
  const { id } = req.params;

  try {
    const job = await JobPosting.findById(id);
    if (!job) {
      return res.status(404).json({ message: 'Job posting not found' });
    }

    await JobPosting.findByIdAndDelete(id);
    // Delete candidates associated with this job
    await Candidate.deleteMany({ jobPosting: id });

    // Create Audit Log
    await AuditLog.create({
      actor: req.user._id,
      action: 'Job Posting Deleted',
      resource: 'JobPosting',
      details: {
        jobId: id,
        title: job.title,
      },
    });

    res.status(200).json({ message: 'Job posting and associated candidates deleted successfully' });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({ message: 'Error deleting job posting' });
  }
};

/**
 * @desc    Get candidate list
 * @route   GET /api/hiring/candidates
 * @access  Private
 */
const getCandidates = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'Manager') {
      if (!req.employee || !req.employee.department) {
        return res.status(200).json([]);
      }
      const jobs = await JobPosting.find({ department: req.employee.department._id }).select('_id');
      const jobIds = jobs.map((j) => j._id);
      query = { jobPosting: { $in: jobIds } };
    }

    const candidates = await Candidate.find(query)
      .populate({
        path: 'jobPosting',
        populate: { path: 'department', select: 'name' },
      })
      .populate('notes.author', 'email')
      .sort({ createdAt: -1 });

    res.status(200).json(candidates);
  } catch (error) {
    console.error('Error fetching candidates:', error);
    res.status(500).json({ message: 'Error retrieving candidate list' });
  }
};

/**
 * @desc    Create candidate profile
 * @route   POST /api/hiring/candidates
 * @access  Private (Admin only)
 */
const createCandidate = async (req, res) => {
  const { name, email, phone, resumeUrl, jobPostingId } = req.body;

  if (!name || !email || !phone || !resumeUrl || !jobPostingId) {
    return res.status(400).json({ message: 'Name, email, phone, resumeUrl, and jobPostingId are required' });
  }

  try {
    const job = await JobPosting.findById(jobPostingId);
    if (!job) {
      return res.status(404).json({ message: 'Job posting not found' });
    }

    const candidate = await Candidate.create({
      name,
      email,
      phone,
      resumeUrl,
      jobPosting: jobPostingId,
    });

    const populatedCandidate = await Candidate.findById(candidate._id)
      .populate({
        path: 'jobPosting',
        populate: { path: 'department', select: 'name' },
      });

    res.status(201).json({
      message: 'Candidate profile added successfully',
      candidate: populatedCandidate,
    });
  } catch (error) {
    console.error('Error creating candidate:', error);
    res.status(500).json({ message: 'Error saving candidate profile' });
  }
};

/**
 * @desc    Update candidate pipeline stage
 * @route   PATCH /api/hiring/candidates/:id/stage
 * @access  Private (Admin only)
 */
const updateCandidateStage = async (req, res) => {
  const { id } = req.params;
  const { stage } = req.body;

  if (!stage) {
    return res.status(400).json({ message: 'Stage is required' });
  }

  try {
    const candidate = await Candidate.findById(id).populate({
      path: 'jobPosting',
      populate: { path: 'department' },
    });

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    const oldStage = candidate.stage;
    candidate.stage = stage;
    await candidate.save();

    // Trigger Notifications to job creator and department managers
    let notifyUserIds = [];

    // Job creator
    if (candidate.jobPosting?.postedBy) {
      notifyUserIds.push(candidate.jobPosting.postedBy);
    }

    // Department managers
    if (candidate.jobPosting?.department) {
      const managers = await Employee.find({
        department: candidate.jobPosting.department._id,
      }).populate('user');
      
      const managerUserIds = managers
        .filter((mgr) => mgr.user && mgr.user.role === 'Manager')
        .map((mgr) => mgr.user._id);
        
      notifyUserIds = [...notifyUserIds, ...managerUserIds];
    }

    // De-duplicate and exclude actor
    const uniqueUserIds = [...new Set(notifyUserIds.map((uid) => uid.toString()))].filter(
      (uid) => uid !== req.user._id.toString()
    );

    if (uniqueUserIds.length > 0) {
      const notifications = uniqueUserIds.map((uid) => ({
        recipient: uid,
        type: 'System',
        message: `Candidate "${candidate.name}" stage updated from "${oldStage}" to "${stage}" for "${candidate.jobPosting.title}"`,
      }));
      await Notification.insertMany(notifications);
    }

    const populatedCandidate = await Candidate.findById(id)
      .populate({
        path: 'jobPosting',
        populate: { path: 'department', select: 'name' },
      })
      .populate('notes.author', 'email');

    res.status(200).json({
      message: 'Candidate stage updated successfully',
      candidate: populatedCandidate,
    });
  } catch (error) {
    console.error('Error updating stage:', error);
    res.status(500).json({ message: 'Error updating candidate stage' });
  }
};

/**
 * @desc    Add candidate notes
 * @route   POST /api/hiring/candidates/:id/notes
 * @access  Private (Admin / Manager only)
 */
const addCandidateNote = async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ message: 'Note text is required' });
  }

  try {
    const candidate = await Candidate.findById(id).populate('jobPosting');
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    // Verify Manager department scope
    if (req.user.role === 'Manager') {
      if (
        !req.employee ||
        !req.employee.department ||
        candidate.jobPosting.department.toString() !== req.employee.department._id.toString()
      ) {
        return res.status(403).json({ message: 'You can only comment on department candidates' });
      }
    }

    candidate.notes.push({
      author: req.user._id,
      text,
      createdAt: new Date(),
    });

    await candidate.save();

    const populatedCandidate = await Candidate.findById(id)
      .populate({
        path: 'jobPosting',
        populate: { path: 'department', select: 'name' },
      })
      .populate('notes.author', 'email');

    res.status(200).json({
      message: 'Interview note logged successfully',
      candidate: populatedCandidate,
    });
  } catch (error) {
    console.error('Error logging note:', error);
    res.status(500).json({ message: 'Error adding interview note' });
  }
};

/**
 * @desc    Delete Candidate profile
 * @route   DELETE /api/hiring/candidates/:id
 * @access  Private (Admin only)
 */
const deleteCandidate = async (req, res) => {
  const { id } = req.params;

  try {
    const candidate = await Candidate.findById(id);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    await Candidate.findByIdAndDelete(id);

    res.status(200).json({ message: 'Candidate deleted successfully' });
  } catch (error) {
    console.error('Error deleting candidate:', error);
    res.status(500).json({ message: 'Error deleting candidate profile' });
  }
};

module.exports = {
  getJobs,
  createJob,
  deleteJob,
  getCandidates,
  createCandidate,
  updateCandidateStage,
  addCandidateNote,
  deleteCandidate,
};
