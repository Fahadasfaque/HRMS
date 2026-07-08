const express = require('express');
const router = express.Router();
const {
  getPolicies,
  createPolicy,
  acknowledgePolicy,
  getComplianceTracker,
} = require('../controllers/policyController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');

router.get('/', protect, checkPermission('policies', 'read'), getPolicies);
router.post('/', protect, checkPermission('policies', 'create'), createPolicy);
router.post('/:id/acknowledge', protect, checkPermission('policies', 'acknowledge'), acknowledgePolicy);
router.get('/:id/acknowledgment-status', protect, checkPermission('policies', 'track_compliance'), getComplianceTracker);

module.exports = router;
