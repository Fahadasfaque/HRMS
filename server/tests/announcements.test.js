const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Announcement = require('../models/Announcement');
const AnnouncementComment = require('../models/AnnouncementComment');

let adminToken = '';
let managerToken = '';
let employeeToken = '';
let employeeId = '';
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
  const emp = await Employee.findOne({ firstName: 'Rohan' });
  if (emp) {
    employeeId = emp._id.toString();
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

describe('Module 2: Communication Hub (Announcements) Test Suite', () => {
  let annId = '';
  let commentId = '';

  describe('Announcements Creation & Scope Boundaries', () => {
    it('should allow Admin to create a pinned announcement', async () => {
      const res = await request(app)
        .post('/api/announcements')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Company Picnic 2026',
          content: 'Join us for the annual company picnic on Saturday.',
          targetRole: 'All',
          pinned: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.announcement).toBeDefined();
      expect(res.body.announcement.pinned).toBe(true);
      annId = res.body.announcement._id;
    });

    it('should reject Employee attempts to create an announcement with 403', async () => {
      const res = await request(app)
        .post('/api/announcements')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          title: 'Unauthorized Employee Announcement',
          content: 'This should not be posted.',
          targetRole: 'All',
        });

      expect(res.status).toBe(403);
    });

    it('should allow Manager to create an announcement for their own department', async () => {
      const res = await request(app)
        .post('/api/announcements')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          title: 'Engineering Sprint Review',
          content: 'Weekly sprint demo at 4 PM.',
          targetRole: 'Employees',
          targetDepartment: managerDeptId,
        });

      expect(res.status).toBe(201);
      expect(res.body.announcement.targetDepartment._id).toBe(managerDeptId);
    });
  });

  describe('Comments & Pinning operations', () => {
    it('should allow employees to comment on announcements', async () => {
      const res = await request(app)
        .post(`/api/announcements/${annId}/comments`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ text: 'Count me in!' });

      expect(res.status).toBe(201);
      expect(res.body.comment).toBeDefined();
      expect(res.body.comment.text).toBe('Count me in!');
      commentId = res.body.comment._id;
    });

    it('should allow Admin to toggle pin status', async () => {
      const res = await request(app)
        .patch(`/api/announcements/${annId}/pin`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.pinned).toBe(false); // Toggled from true to false
    });
  });

  // Clean up created models
  afterAll(async () => {
    if (annId) {
      await Announcement.findByIdAndDelete(annId);
      await AnnouncementComment.deleteMany({ announcement: annId });
    }
    // Delete any engineering sprint reviews created
    await Announcement.deleteMany({ title: 'Engineering Sprint Review' });
  });
});
