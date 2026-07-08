const express = require('express');
const router = express.Router();
const {
  getJobs,
  createJob,
  deleteJob,
  getCandidates,
  createCandidate,
  updateCandidateStage,
  addCandidateNote,
  deleteCandidate,
} = require('../controllers/hiringController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/jobs', protect, checkPermission('hiring', 'read_job'), getJobs);
router.post('/jobs', protect, checkPermission('hiring', 'create_job'), createJob);
router.delete('/jobs/:id', protect, checkPermission('hiring', 'delete_job'), deleteJob);

router.get('/candidates', protect, checkPermission('hiring', 'read_candidate'), getCandidates);
router.post('/candidates', protect, checkPermission('hiring', 'create_candidate'), createCandidate);
router.patch('/candidates/:id/stage', protect, checkPermission('hiring', 'move_stage'), updateCandidateStage);
router.post('/candidates/:id/notes', protect, checkPermission('hiring', 'add_candidate_note'), addCandidateNote);
router.delete('/candidates/:id', protect, checkPermission('hiring', 'delete_candidate'), deleteCandidate);

module.exports = router;
