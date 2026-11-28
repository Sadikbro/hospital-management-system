/**
 * Diagnosis recorded by a doctor, with embedded vital signs (Module C, F-08).
 * @module models/Diagnosis
 */
const mongoose = require('mongoose');

const vitalSignsSchema = new mongoose.Schema({
  temperatureC: { type: Number, min: 30, max: 45 },
  bloodPressure: { type: String, default: '' },
  pulseBpm: { type: Number, min: 20, max: 250 },
  weightKg: { type: Number, min: 0.5, max: 400 },
  heightCm: { type: Number, min: 30, max: 260 },
}, { _id: false });

const amendmentSchema = new mongoose.Schema({
  changes: { type: Object, required: true },
  reason: { type: String, required: true },
  amendedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  amendedAt: { type: Date, default: Date.now },
}, { _id: false });

const diagnosisSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true,
  },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
  chiefComplaint: { type: String, required: true },
  symptoms: { type: String, default: '' },
  findings: { type: String, default: '' },
  diagnosisText: { type: String, required: true },
  icd10Code: { type: String, default: '' },
  followUpDate: { type: Date, default: null },
  vitals: { type: vitalSignsSchema, default: {} },
  amendments: { type: [amendmentSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Diagnosis', diagnosisSchema);
