/**
 * Doctor profiles and weekly availability (Module A, F-03).
 * @module services/doctor
 */
const Doctor = require('../models/Doctor');
const DoctorAvailability = require('../models/DoctorAvailability');
const User = require('../models/User');
const authService = require('./auth.service');
const { ROLES } = require('../utils/constants');
const { toMinutes } = require('../utils/time');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errors');
const { escapeRegex } = require('./patient.service');

/**
 * Checks availability rows: end after start, at least one slot, no overlap on the same day.
 * @param {Array<{dayOfWeek: number, startTime: string, endTime: string, slotMinutes: number}>}
 *   rows - Weekly availability.
 * @throws {ValidationError} When a row is not usable.
 */
function validateAvailability(rows = []) {
  const byDay = {};
  rows.forEach((row) => {
    const start = toMinutes(row.startTime);
    const end = toMinutes(row.endTime);
    if (end <= start) {
      throw new ValidationError(`End time must be after start time (${row.startTime} to ${row.endTime})`);
    }
    if (end - start < (row.slotMinutes || 15)) {
      throw new ValidationError('Working period is shorter than one slot');
    }
    byDay[row.dayOfWeek] = byDay[row.dayOfWeek] || [];
    byDay[row.dayOfWeek].forEach(([s, e]) => {
      if (start < e && s < end) {
        throw new ValidationError('Working periods on the same day overlap');
      }
    });
    byDay[row.dayOfWeek].push([start, end]);
  });
}

/**
 * Replaces a doctor's weekly availability.
 * @param {string} doctorId - Doctor ID.
 * @param {object[]} rows - New availability rows.
 * @returns {Promise<object[]>} Saved rows.
 */
async function setAvailability(doctorId, rows) {
  validateAvailability(rows);
  await DoctorAvailability.deleteMany({ doctorId });
  return DoctorAvailability.insertMany(rows.map((r) => ({ ...r, doctorId })));
}

/**
 * Adds a doctor with a Doctor login (UC-03 main flow).
 * @param {object} data - Validated doctor data, availability, username and password.
 * @returns {Promise<object>} Doctor with availability.
 * @throws {ConflictError} Registration number already used.
 */
async function createDoctor(data) {
  const {
    username, password, availability = [], ...profile
  } = data;
  validateAvailability(availability);
  if (await Doctor.findOne({ registrationNo: profile.registrationNo })) {
    throw new ConflictError('A doctor with this registration number already exists');
  }
  const user = await authService.createUser({
    username, password, name: profile.name, role: ROLES.DOCTOR,
  });
  const doctor = await Doctor.create({ ...profile, userId: user._id });
  user.doctorId = doctor._id;
  await user.save();
  const rows = await setAvailability(doctor._id, availability);
  return { ...doctor.toJSON(), availability: rows };
}

/**
 * Lists doctors, optionally filtered (UC-04 step 1).
 * @param {object} [filters] - Filters.
 * @param {string} [filters.q] - Name, specialization or department text.
 * @param {string} [filters.specialization] - Exact specialization.
 * @param {boolean} [filters.includeInactive=false] - Include deactivated doctors.
 * @returns {Promise<object[]>} Doctors with their availability.
 */
async function listDoctors({ q, specialization, includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { active: true };
  if (specialization) {
    filter.specialization = String(specialization);
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: pattern }, { specialization: pattern }, { department: pattern }];
  }
  const doctors = await Doctor.find(filter).sort({ name: 1 }).lean();
  const ids = doctors.map((d) => d._id);
  const rows = await DoctorAvailability.find({ doctorId: { $in: ids } }).lean();
  return doctors.map((d) => ({
    ...d,
    availability: rows.filter((r) => String(r.doctorId) === String(d._id))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek),
  }));
}

/**
 * Gets one doctor with availability.
 * @param {string} id - Doctor ID.
 * @returns {Promise<object>} Doctor.
 */
async function getDoctor(id) {
  const doctor = await Doctor.findById(id).lean();
  if (!doctor) {
    throw new NotFoundError('Doctor not found');
  }
  const availability = await DoctorAvailability.find({ doctorId: id })
    .sort({ dayOfWeek: 1 }).lean();
  return { ...doctor, availability };
}

/**
 * Edits a doctor (UC-03 A1) or deactivates them (A2).
 * @param {string} id - Doctor ID.
 * @param {object} changes - Validated changes; availability replaces the old rows.
 * @returns {Promise<object>} Updated doctor.
 */
async function updateDoctor(id, changes) {
  const { availability, ...profile } = changes;
  const doctor = await Doctor.findById(id);
  if (!doctor) {
    throw new NotFoundError('Doctor not found');
  }
  Object.assign(doctor, profile);
  await doctor.save();
  if (availability) {
    await setAvailability(id, availability);
  }
  if (profile.active !== undefined || profile.name) {
    await User.findByIdAndUpdate(doctor.userId, {
      status: doctor.active ? 'ACTIVE' : 'INACTIVE', name: doctor.name,
    });
  }
  return getDoctor(id);
}

/**
 * Lists distinct specializations for filter drop-downs.
 * @returns {Promise<string[]>} Specializations.
 */
function listSpecializations() {
  return Doctor.distinct('specialization', { active: true });
}

module.exports = {
  validateAvailability,
  setAvailability,
  createDoctor,
  listDoctors,
  getDoctor,
  updateDoctor,
  listSpecializations,
};
