/**
 * Doctor profile (Module A, F-03).
 * @module models/Doctor
 */
const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  department: { type: String, required: true, trim: true },
  qualification: { type: String, default: '' },
  registrationNo: {
    type: String, required: true, unique: true, trim: true,
  },
  consultationFee: { type: Number, min: 0, default: 800 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Doctor', doctorSchema);
