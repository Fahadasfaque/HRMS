const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Task = require('../models/Task');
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

describe('Module 4: Team Tasks Test Suite', () => {
  let taskId = '';

  describe('Task Assignment & Role Protections', () => {
    it('should allow Manager to assign a task to department employees', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          assignedTo: employeeId,
          title: 'Format CSS Variables',
          description: 'Apply dark mode CSS properties inside index.css.',
          dueDate: new Date('2026-08-01'),
          priority: 'High',
        });

      expect(res.status).toBe(201);
      expect(res.body.task).toBeDefined();
      expect(res.body.task.title).toBe('Format CSS Variables');
      taskId = res.body.task._id;
    });

    it('should reject Employee attempts to assign tasks with 403', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          assignedTo: employeeId,
          title: 'Rogue Task',
          description: 'Employees cannot assign tasks.',
          dueDate: new Date('2026-08-01'),
        });

      expect(res.status).toBe(403);
    });

    it('should allow Employee to update their task status', async () => {
      const res = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ status: 'In Progress' });

      expect(res.status).toBe(200);
      expect(res.body.task.status).toBe('In Progress');
    });

    it('should block Employee from updating the priority or title of a task', async () => {
      const res = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ priority: 'Low', title: 'Unauthorized Modification' });

      expect(res.status).toBe(200);
      expect(res.body.task.priority).toBe('High'); // Unchanged
      expect(res.body.task.title).toBe('Format CSS Variables'); // Unchanged
    });
  });

  describe('Task Completion Notifications Trigger', () => {
    it('should notify the Manager when an Employee marks a task Done', async () => {
      // Clear notifications
      await Notification.deleteMany({});

      const res = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ status: 'Done' });

      expect(res.status).toBe(200);
      expect(res.body.task.status).toBe('Done');

      // Verify manager received completion notification
      const mgrUser = await User.findOne({ email: 'manager@mobihr.com' });
      const notify = await Notification.findOne({ recipient: mgrUser._id });
      expect(notify).toBeDefined();
      expect(notify.message).toContain('marked task as Done: "Format CSS Variables"');
    });
  });

  // Clean up
  afterAll(async () => {
    if (taskId) {
      await Task.findByIdAndDelete(taskId);
    }
  });
});
