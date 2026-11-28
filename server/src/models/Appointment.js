/**
 * Appointment between a patient and a doctor (Module B, F-05/F-06; Module C, F-07).
 * @module models/Appointment
 */
const mongoose = require('mongoose');
const { APPOINTMENT_STATUS } = require('../utils/constants');

const appointmentSchema = new mongoose.Schema({
  appointmentNo: { type: String, unique: true },
  patientId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true,
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true,
  },
  dateTime: { type: Date, required: true },
  reason: { type: String, default: '' },
  status: {
    type: String,
    enum: Object.values(APPOINTMENT_STATUS),
    default: APPOINTMENT_STATUS.REQUESTED,
  },
  cancelReason: { type: String, default: '' },
  bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  billId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', default: null },
}, { timestamps: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
