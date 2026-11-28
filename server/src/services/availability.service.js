/**
 * Free slot calculation (Module B, F-04).
 * @module services/availability
 */
const Doctor = require('../models/Doctor');
const DoctorAvailability = require('../models/DoctorAvailability');
const Appointment = require('../models/Appointment');
const { ACTIVE_APPOINTMENT_STATUSES, NEXT_DATE_SEARCH_DAYS } = require('../utils/constants');
const {
  toMinutes, toHHMM, dayOfWeek, localDateTime, dayRange, addDays,
} = require('../utils/time');
const { NotFoundError, ValidationError } = require('../utils/errors');

/**
 * Pure function: works out the free slots of one day.
 * @param {object[]} availability - The doctor's weekly rows.
 * @param {Date[]} booked - Start times already booked that day.
 * @param {string} date - "YYYY-MM-DD".
 * @param {Date} [now=new Date()] - Slots before this instant are not offered.
 * @returns {string[]} Free slot start times as "HH:mm", sorted.
 */
function calculateFreeSlots(availability, booked, date, now = new Date()) {
  const weekday = dayOfWeek(date);
  const bookedSet = new Set(booked.map((d) => new Date(d).getTime()));
  const slots = [];
  availability.filter((row) => row.dayOfWeek === weekday).forEach((row) => {
    const step = row.slotMinutes || 15;
    const end = toMinutes(row.endTime);
    for (let m = toMinutes(row.startTime); m + step <= end; m += step) {
      const time = toHHMM(m);
      const instant = localDateTime(date, time);
      if (instant > now && !bookedSet.has(instant.getTime())) {
        slots.push(time);
      }
    }
  });
  return slots.sort();
}

/**
 * Loads data and returns free slots for a doctor on a date.
 * @param {string} doctorId - Doctor ID.
 * @param {string} date - "YYYY-MM-DD".
 * @param {Date} [now=new Date()] - Current time.
 * @returns {Promise<string[]>} Free slot times.
 */
async function getFreeSlots(doctorId, date, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    throw new ValidationError('Date must be in YYYY-MM-DD format');
  }
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.active) {
    throw new NotFoundError('Doctor not found');
  }
  const { start, end } = dayRange(date);
  const [availability, appointments] = await Promise.all([
    DoctorAvailability.find({ doctorId }).lean(),
    Appointment.find({
      doctorId, dateTime: { $gte: start, $lt: end }, status: { $in: ACTIVE_APPOINTMENT_STATUSES },
    }).select('dateTime').lean(),
  ]);
  return calculateFreeSlots(availability, appointments.map((a) => a.dateTime), date, now);
}

/**
 * Free slots plus the next date with a free slot when the chosen day is full (UC-04 A1).
 * @param {string} doctorId - Doctor ID.
 * @param {string} date - "YYYY-MM-DD".
 * @param {Date} [now=new Date()] - Current time.
 * @returns {Promise<{date: string, slots: string[], nextAvailableDate: (string|null)}>} Result.
 */
async function getAvailability(doctorId, date, now = new Date()) {
  const slots = await getFreeSlots(doctorId, date, now);
  let nextAvailableDate = null;
  if (slots.length === 0) {
    for (let i = 1; i <= NEXT_DATE_SEARCH_DAYS && !nextAvailableDate; i += 1) {
      const candidate = addDays(date, i);
      // Sequential on purpose: stop at the first date that has a slot.
      // eslint-disable-next-line no-await-in-loop
      const free = await getFreeSlots(doctorId, candidate, now);
      if (free.length > 0) {
        nextAvailableDate = candidate;
      }
    }
  }
  return { date, slots, nextAvailableDate };
}

module.exports = { calculateFreeSlots, getFreeSlots, getAvailability };
