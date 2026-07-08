const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Goal = require('../models/Goal');
const Notification = require('../models/Notification');

let adminToken = '';
let managerToken = '';
let employeeToken = '';
let employeeId = '';
let employeeUserId = '';
let managerDeptId = '';

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/mobi_hr');
  }

  // Admin login
  const adminRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@mobihr.com', password: 'Password123' });
  adminToken = adminRes.body.accessToken;

  // Manager login
  const managerRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'manager@mobihr.com', password: 'Password123' });
  managerToken = managerRes.body.accessToken;

  // Employee login
  const employeeRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'employee@mobihr.com', password: 'Password123' });
  employeeToken = employeeRes.body.accessToken;

  // Fetch employee details
  const testUser = await User.findOne({ email: 'employee@mobihr.com' });
  if (testUser) {
    const emp = await Employee.findOne({ user: testUser._id }).populate('user');
    if (emp) {
      employeeId = emp._id.toString();
      employeeUserId = emp.user._id.toString();
    }
  }

  // Fetch manager details to get their department
  const mgrUser = await User.findOne({ email: 'manager@mobihr.com' });
  if (mgrUser) {
    const mgr = await Employee.findOne({ user: mgrUser._id });
    if (mgr && mgr.department) {
      managerDeptId = mgr.department.toString();
    }
  }
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Module 3: Goals & Performance (OKRs) Test Suite', () => {
  let goalId = '';

  describe('Goal Setting & Field Scoping', () => {
    it('should allow Manager to assign a goal to their department employee', async () => {
      const res = await request(app)
        .post('/api/goals')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          employeeId,
          title: 'Master Shadcn Setup',
          description: 'Deploy premium UI elements across all dashboard panels.',
          targetDate: new Date('2026-08-01'),
        });

      expect(res.status).toBe(201);
      expect(res.body.goal).toBeDefined();
      expect(res.body.goal.title).toBe('Master Shadcn Setup');
      goalId = res.body.goal._id;
    });

    it('should allow Employee to update progress of their own goal', async () => {
      const res = await request(app)
        .patch(`/api/goals/${goalId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ progress: 50 });

      expect(res.status).toBe(200);
      expect(res.body.goal.progress).toBe(50);
      expect(res.body.goal.status).toBe('In Progress');
    });

    it('should reject Employee attempts to update the title or description of a goal', async () => {
      const res = await request(app)
        .patch(`/api/goals/${goalId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ title: 'Hack Title Attempt' });

      // Title should not change, progress stays 50
      expect(res.status).toBe(200);
      expect(res.body.goal.title).toBe('Master Shadcn Setup');
    });
  });

  describe('Check-in Log Notification Triggers', () => {
    it('should notify the Manager when an Employee posts a check-in', async () => {
      // Clear notifications
      await Notification.deleteMany({});

      const res = await request(app)
        .post(`/api/goals/${goalId}/checkin`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ note: 'Completed shadcn sheets setup.' });

      expect(res.status).toBe(200);

      // Verify manager received notification
      const mgrUser = await User.findOne({ email: 'manager@mobihr.com' });
      const notify = await Notification.findOne({ recipient: mgrUser._id });
      expect(notify).toBeDefined();
      expect(notify.message).toContain('posted a check-in on goal: "Master Shadcn Setup"');
    });
  });

  // Clean up models
  afterAll(async () => {
    if (goalId) {
      await Goal.findByIdAndDelete(goalId);
    }
  });
});
