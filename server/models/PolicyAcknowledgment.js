const mongoose = require('mongoose');

const policyAcknowledgmentSchema = new mongoose.Schema(
  {
    policy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Policy',
      required: true,
      index: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    acknowledgedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure an employee can only acknowledge a policy once
policyAcknowledgmentSchema.index({ policy: 1, employee: 1 }, { unique: true });

module.exports = mongoose.model('PolicyAcknowledgment', policyAcknowledgmentSchema);
