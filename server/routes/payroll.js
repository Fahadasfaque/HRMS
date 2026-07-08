const express = require('express');
const router = express.Router();
const {
  generatePayroll,
  getPayrolls,
  getPayrollById,
  downloadPayslip,
} = require('../controllers/payrollController');
const { protect } = require('../middleware/auth');
const checkPermission = require('../middleware/checkPermission');
const { validateBody, payrollSchema } = require('../middleware/validate');

router.post('/', protect, checkPermission('payroll', 'generate'), validateBody(payrollSchema), generatePayroll);
router.get('/', protect, checkPermission('payroll', 'read'), getPayrolls);
router.get('/:id/download', protect, checkPermission('payroll', 'read'), downloadPayslip);
router.get('/:id', protect, checkPermission('payroll', 'read'), getPayrollById);

module.exports = router;
