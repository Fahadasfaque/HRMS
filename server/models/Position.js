const mongoose = require('mongoose');

const positionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual populate to list all employees assigned to this position
positionSchema.virtual('assignedEmployees', {
  ref: 'Employee',
  localField: '_id',
  foreignField: 'position',
});

positionSchema.set('toJSON', { virtuals: true });
positionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Position', positionSchema);
