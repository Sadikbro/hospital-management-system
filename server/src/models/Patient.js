/**
 * Patient record (Module A, F-02).
 * @module models/Patient
 */
const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  patientNo: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true, default: '' },
  address: { type: String, trim: true, default: '' },
  bloodGroup: { type: String, default: '' },
  allergies: { type: [String], default: [] },
  emergencyContact: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

patientSchema.index({ name: 'text', phone: 1 });

module.exports = mongoose.model('Patient', patientSchema);
