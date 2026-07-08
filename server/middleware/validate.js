const { z } = require('zod');

// Helper to format validation errors
const validateBody = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.errors || error.issues || [];
      const errors = issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      return res.status(400).json({
        message: 'Validation failed',
        errors,
      });
    }
    next(error);
  }
};

// Authentication validation schemas
const requestOtpSchema = z.object({
  email: z.string({ required_error: 'Email is required' })
    .email('Invalid email address')
    .transform((val) => val.toLowerCase().trim()),
});

const verifyOtpSchema = z.object({
  email: z.string({ required_error: 'Email is required' })
    .email('Invalid email address')
    .transform((val) => val.toLowerCase().trim()),
  otp: z.string({ required_error: 'OTP is required' })
    .length(6, 'OTP must be exactly 6 characters')
    .regex(/^\d+$/, 'OTP must contain numbers only'),
});

const loginSchema = z.object({
  email: z.string({ required_error: 'Email is required' })
    .email('Invalid email address')
    .transform((val) => val.toLowerCase().trim()),
  password: z.string({ required_error: 'Password is required' }),
});

// Leave request schemas
const leaveSchema = z.object({
  leaveType: z.enum(['Sick', 'Casual', 'Earned'], {
    required_error: 'Leave type is required',
    invalid_type_error: 'Leave type must be Sick, Casual, or Earned',
  }),
  startDate: z.string({ required_error: 'Start date is required' })
    .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid start date format' }),
  endDate: z.string({ required_error: 'End date is required' })
    .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid end date format' }),
  reason: z.string({ required_error: 'Reason is required' })
    .min(5, 'Reason must be at least 5 characters long')
    .trim(),
});

// Payroll generation schemas
const payrollSchema = z.object({
  employeeId: z.string({ required_error: 'Employee ID is required' })
    .regex(/^[0-9a-fA-F]{24}$/, 'Invalid employee ID format'),
  month: z.number({ required_error: 'Month is required' })
    .min(1, 'Month must be between 1 and 12')
    .max(12, 'Month must be between 1 and 12'),
  year: z.number({ required_error: 'Year is required' })
    .min(2020, 'Year must be greater than or equal to 2020'),
  allowances: z.array(
    z.object({
      type: z.string().trim(),
      amount: z.number().nonnegative('Allowance amount cannot be negative'),
    })
  ).default([]),
  deductions: z.array(
    z.object({
      type: z.string().trim(),
      amount: z.number().nonnegative('Deduction amount cannot be negative'),
    })
  ).default([]),
});

module.exports = {
  validateBody,
  requestOtpSchema,
  verifyOtpSchema,
  loginSchema,
  leaveSchema,
  payrollSchema,
};
