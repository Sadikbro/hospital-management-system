/**
 * Prescription with embedded medicine lines (Module C, F-09).
 * @module models/Prescription
 */
const mongoose = require('mongoose');
const { PRESCRIPTION_STATUS } = require('../utils/constants');

const itemSchema = new mongoose.Schema({
  medicineName: { type: String, required: true },
  strength: { type: String, default: '' },
  form: { type: String, default: '' },
  dose: { type: String, required: true },
  frequency: { type: String, required: true },
  durationDays: {
    type: Number, min: 1, max: 365, required: true,
  },
  instructions: { type: String, default: '' },
}, { _id: false });

const prescriptionSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true,
  },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  diagnosisId: { type: mongoose.Schema.Types.ObjectId, ref: 'Diagnosis', required: true },
  items: {
    type: [itemSchema],
    validate: [(v) => v.length > 0, 'At least one medicine is required'],
  },
  advice: { type: String, default: '' },
  reviewDate: { type: Date, default: null },
  status: {
    type: String,
    enum: Object.values(PRESCRIPTION_STATUS),
    default: PRESCRIPTION_STATUS.ACTIVE,
  },
  allergyOverrideReason: { type: String, default: '' },
  cancelReason: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Prescription', prescriptionSchema);
