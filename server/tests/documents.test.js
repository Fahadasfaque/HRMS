const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Document = require('../models/Document');
const Policy = require('../models/Policy');
const PolicyAcknowledgment = require('../models/PolicyAcknowledgment');

let adminToken = '';
let managerToken = '';
let employeeToken = '';
let employeeId = '';
let employeeUserId = '';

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
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Module 1: Documents & Policy Acknowledgment Test Suite', () => {
  let docId = '';
  let policyId = '';

  describe('Document CRUD & Permissions', () => {
    it('should allow Admin to upload a document', async () => {
      const res = await request(app)
        .post('/api/documents')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          employeeId,
          title: 'Employment Offer Letter',
          fileUrl: 'data:application/pdf;base64,JVBERi0xLjQKJ...',
          category: 'Offer Letter',
        });

      expect(res.status).toBe(201);
      expect(res.body.document).toBeDefined();
      expect(res.body.document.title).toBe('Employment Offer Letter');
      docId = res.body.document._id;
    });

    it('should reject Manager attempts to upload a document with 403', async () => {
      const res = await request(app)
        .post('/api/documents')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          employeeId,
          title: 'Unauthorized Contract',
          fileUrl: 'data:application/pdf;base64,JVBERi0xLjQKJ...',
          category: 'Contract',
        });

      expect(res.status).toBe(403);
    });

    it('should allow Employees to view their own documents', async () => {
      const res = await request(app)
        .get('/api/documents')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      // Offers own and company-wide documents
      const hasOffer = res.body.some((d) => d._id === docId);
      expect(hasOffer).toBe(true);
    });
  });

  describe('Policy Publishing & Compliance Tracker', () => {
    it('should allow Admin to publish a policy requiring acknowledgment', async () => {
      const res = await request(app)
        .post('/api/policies')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Remote Work Operations Manual v3',
          content: 'This manual defines core check-in routines and geofencing ranges...',
          requiresAcknowledgment: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.policy).toBeDefined();
      expect(res.body.policy.requiresAcknowledgment).toBe(true);
      policyId = res.body.policy._id;
    });

    it('should allow Employee to acknowledge a policy', async () => {
      const res = await request(app)
        .post(`/api/policies/${policyId}/acknowledge`)
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Policy acknowledged successfully');
    });

    it('should allow Admin to fetch compliance tracker status', async () => {
      const res = await request(app)
        .get(`/api/policies/${policyId}/acknowledgment-status`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.complianceList).toBeDefined();
      
      const empLog = res.body.complianceList.find((c) => c.employeeId === employeeId);
      expect(empLog).toBeDefined();
      expect(empLog.acknowledged).toBe(true);
    });
  });

  // Clean up documents / policies created during tests
  afterAll(async () => {
    if (docId) {
      await Document.findByIdAndDelete(docId);
    }
    if (policyId) {
      await Policy.findByIdAndDelete(policyId);
      await PolicyAcknowledgment.deleteMany({ policy: policyId });
    }
  });
});
