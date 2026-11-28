/**
 * Weekly working hours of a doctor (Module A, F-03; used by F-04).
 * @module models/DoctorAvailability
 */
const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  doctorId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true,
  },
  dayOfWeek: {
    type: Number, min: 0, max: 6, required: true,
  },
  startTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
  endTime: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
  slotMinutes: {
    type: Number, min: 5, max: 120, default: 15,
  },
});

module.exports = mongoose.model('DoctorAvailability', availabilitySchema);
