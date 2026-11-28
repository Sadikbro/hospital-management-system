/**
 * Dashboard numbers for each role.
 * @module services/stats
 */
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const LabTestRequest = require('../models/LabTestRequest');
const Bill = require('../models/Bill');
const { APPOINTMENT_STATUS, LAB_STATUS, BILL_STATUS } = require('../utils/constants');
const { dayRange } = require('../utils/time');

/** Dhaka is UTC+6. */
const HOSPITAL_OFFSET_MS = 6 * 60 * 60 * 1000;

/**
 * Today's date in hospital time as YYYY-MM-DD.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {string} Date string.
 */
function hospitalToday(now = new Date()) {
  return new Date(now.getTime() + HOSPITAL_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Summary counts shown on the dashboard.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Counts.
 */
async function getSummary(user) {
  const { start, end } = dayRange(hospitalToday());
  const todayQuery = { dateTime: { $gte: start, $lt: end } };
  if (user.doctorId) {
    todayQuery.doctorId = user.doctorId;
  }
  if (user.patientId) {
    todayQuery.patientId = user.patientId;
  }
  const [patients, doctors, today, pendingLabs, unpaidBills, upcoming] = await Promise.all([
    Patient.countDocuments(),
    Doctor.countDocuments({ active: true }),
    Appointment.countDocuments(todayQuery),
    LabTestRequest.countDocuments({
      status: { $nin: [LAB_STATUS.COMPLETED, LAB_STATUS.CANCELLED] },
    }),
    Bill.countDocuments({ status: { $in: [BILL_STATUS.UNPAID, BILL_STATUS.PARTIALLY_PAID] } }),
    Appointment.countDocuments({
      ...(user.patientId ? { patientId: user.patientId } : {}),
      dateTime: { $gte: new Date() },
      status: APPOINTMENT_STATUS.CONFIRMED,
    }),
  ]);
  return {
    patients, doctors, todayAppointments: today, pendingLabs, unpaidBills, upcoming,
  };
}

module.exports = { hospitalToday, getSummary };
