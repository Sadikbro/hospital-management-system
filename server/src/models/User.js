/**
 * User account used to log in (Module A, F-01).
 * @module models/User
 */
const mongoose = require('mongoose');
const { ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema({
  username: {
    type: String, required: true, unique: true, lowercase: true, trim: true,
  },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: Object.values(ROLES), required: true },
  status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  failedLogins: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  lastLogin: { type: Date, default: null },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', default: null },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
}, { timestamps: true });

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    const { passwordHash, ...rest } = ret;
    return rest;
  },
});

module.exports = mongoose.model('User', userSchema);
