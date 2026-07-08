const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const JobPosting = require('../models/JobPosting');
const Candidate = require('../models/Candidate');
const Notification = require('../models/Notification');

let adminToken = '';
let managerToken = '';
let employeeToken = '';
let departmentId = '';
let managerUserId = '';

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

  const mgrUser = await User.findOne({ email: 'manager@mobihr.com' });
  if (mgrUser) {
    managerUserId = mgrUser._id.toString();
    const mgrEmp = await Employee.findOne({ user: mgrUser._id });
    if (mgrEmp && mgrEmp.department) {
      departmentId = mgrEmp.department.toString();
    }
  }

  if (!departmentId) {
    const dept = await Department.findOne({});
    if (dept) {
      departmentId = dept._id.toString();
    }
  }
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Module 5: Hiring / ATS Test Suite', () => {
  let jobId = '';
  let candidateId = '';

  describe('Job Posting Management', () => {
    it('should allow Admin to create a job posting', async () => {
      const res = await request(app)
        .post('/api/hiring/jobs')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Senior Node.js Developer',
          departmentId,
          description: 'Build premium secure API modules.',
          status: 'Open',
        });

      expect(res.status).toBe(201);
      expect(res.body.job).toBeDefined();
      expect(res.body.job.title).toBe('Senior Node.js Developer');
      jobId = res.body.job._id;
    });

    it('should block Managers from creating job postings with 403', async () => {
      const res = await request(app)
        .post('/api/hiring/jobs')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          title: 'Manager Job Opening',
          departmentId,
          description: 'Should fail.',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('Candidate Pipeline', () => {
    it('should allow Admin to create a candidate profile', async () => {
      const res = await request(app)
        .post('/api/hiring/candidates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Jane Doe',
          email: 'jane.doe@gmail.com',
          phone: '+919999999999',
          resumeUrl: 'data:application/pdf;base64,JVBERi0xLjQKJcFS...',
          jobPostingId: jobId,
        });

      expect(res.status).toBe(201);
      expect(res.body.candidate).toBeDefined();
      expect(res.body.candidate.name).toBe('Jane Doe');
      candidateId = res.body.candidate._id;
    });

    it('should allow Managers/Admins to log comments/notes on a candidate', async () => {
      const res = await request(app)
        .post(`/api/hiring/candidates/${candidateId}/notes`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ text: 'Strong backend skills, recommend screening.' });

      expect(res.status).toBe(200);
      expect(res.body.candidate.notes.length).toBe(1);
      expect(res.body.candidate.notes[0].text).toBe('Strong backend skills, recommend screening.');
    });

    it('should notify the job poster when Admin transitions candidate stage', async () => {
      // Clear notifications
      await Notification.deleteMany({});

      const res = await request(app)
        .patch(`/api/hiring/candidates/${candidateId}/stage`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stage: 'Interview' });

      expect(res.status).toBe(200);
      expect(res.body.candidate.stage).toBe('Interview');

      // Verify notification sent to manager (who belongs to target department)
      const notify = await Notification.findOne({ recipient: managerUserId });
      expect(notify).toBeDefined();
      expect(notify.message).toContain('stage updated from "Applied" to "Interview"');
    });

    it('should block Employees from reading candidates pipeline data with 403', async () => {
      const res = await request(app)
        .get('/api/hiring/candidates')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(res.status).toBe(403);
    });
  });

  // Clean up
  afterAll(async () => {
    if (candidateId) {
      await Candidate.findByIdAndDelete(candidateId);
    }
    if (jobId) {
      await JobPosting.findByIdAndDelete(jobId);
    }
  });
});
