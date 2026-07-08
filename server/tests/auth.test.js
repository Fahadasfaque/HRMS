const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Payroll = require('../models/Payroll');

let adminToken = '';
let managerToken = '';
let employeeId = '';

beforeAll(async () => {
  // Wait until mongoose is connected (if not already)
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mobi_hr');
  }

  // Obtain an Admin Auth Token
  const adminRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@mobihr.com', password: 'Password123' });
  adminToken = adminRes.body.accessToken;

  // Obtain a Manager Auth Token
  const managerRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'manager@mobihr.com', password: 'Password123' });
  managerToken = managerRes.body.accessToken;

  // Fetch employee ID to use for payroll testing
  const emp = await Employee.findOne({ firstName: 'Employee' });
  if (emp) {
    employeeId = emp._id.toString();
  }
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Mobi HR Hardening & Validation Test Suite', () => {
  
  // 1. Role Block Access Control Test
  describe('RBAC Route Protection', () => {
    it('should reject requests without authorization header with 401', async () => {
      const res = await request(app).get('/api/employees');
      expect(res.status).toBe(401);
    });

    it('should reject standard managers trying to access admin-only payroll configurations with 403', async () => {
      const res = await request(app)
        .post('/api/payroll')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ employeeId, month: 12, year: 2026 });
      expect(res.status).toBe(403);
    });
  });

  // 2. Auth OTP Request Flow
  describe('OTP Generation API', () => {
    it('should successfully issue a 6-digit verification code check status for valid account email', async () => {
      const res = await request(app)
        .post('/api/auth/request-otp')
        .send({ email: 'employee@mobihr.com' });
      expect(res.status).toBe(200);
      expect(res.body.message).toContain('OTP sent successfully');
    });
  });

  // 3. JWT Silent Refresh Cookie Handler
  describe('JWT Token Refresh Endpoint', () => {
    it('should return 401 when trying to refresh without a cookie present', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({});
      expect(res.status).toBe(401);
    });
  });

  // 4. Input Schema Validation
  describe('Request Body Validation Middleware', () => {
    it('should reject OTP requests with malformed email addresses with 400', async () => {
      const res = await request(app)
        .post('/api/auth/request-otp')
        .send({ email: 'invalid-email-format' });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
      expect(res.body.errors[0].field).toBe('email');
    });

    it('should reject leave requests with missing start or end dates with 400', async () => {
      const res = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ leaveType: 'Sick', reason: 'Short sick leave application' });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
    });
  });

  // 5. Payroll Server recalculation & Net Override Protection
  describe('Payroll Recalculation Safety', () => {
    it('should ignore client-supplied netSalary and calculate it server-side', async () => {
      if (!employeeId) return;

      // Clean existing payroll for Dec 2026 if present
      await Payroll.deleteOne({ employee: employeeId, month: 12, year: 2026 });

      const empProfile = await Employee.findById(employeeId);
      const basicSalary = empProfile.salary;

      const allowances = [{ type: 'Special HRA', amount: 5000 }];
      const deductions = [{ type: 'Tax Deduction', amount: 2000 }];
      const expectedNetSalary = basicSalary + 5000 - 2000;

      // Submit payroll request with a malicious netSalary override (999999)
      const res = await request(app)
        .post('/api/payroll')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          employeeId,
          month: 12,
          year: 2026,
          allowances,
          deductions,
          netSalary: 999999, // client attempt to override net salary
        });

      expect(res.status).toBe(201);
      expect(res.body.payroll.netSalary).toBe(expectedNetSalary);
      expect(res.body.payroll.netSalary).not.toBe(999999);

      // Clean up test payroll
      await Payroll.deleteOne({ _id: res.body.payroll._id });
    });
  });
});
