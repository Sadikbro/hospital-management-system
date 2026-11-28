/**
 * Creating and cancelling prescriptions with an allergy check (Module C, F-09).
 * @module services/prescription
 */
const Prescription = require('../models/Prescription');
const Diagnosis = require('../models/Diagnosis');
const Patient = require('../models/Patient');
const Medicine = require('../models/Medicine');
const auditService = require('./audit.service');
const { PRESCRIPTION_STATUS, ROLES } = require('../utils/constants');
const {
  NotFoundError, ForbiddenError, ValidationError, ConflictError, InvalidStatusError,
} = require('../utils/errors');
const { escapeRegex } = require('./patient.service');

/**
 * Pure function: finds medicine lines that match a recorded allergy (UC-09 step 3).
 * Matching is case-insensitive and works both ways, so "Penicillin" matches
 * "Amoxicillin/penicillin" and "Amoxicillin" matches an allergy "amoxicillin".
 * @param {Array<{medicineName: string}>} items - Prescription lines.
 * @param {string[]} allergies - Patient allergies.
 * @returns {Array<{medicineName: string, allergy: string}>} Matches.
 */
function findAllergyMatches(items, allergies = []) {
  const matches = [];
  items.forEach((item) => {
    const name = item.medicineName.toLowerCase();
    allergies.forEach((allergy) => {
      const a = allergy.toLowerCase().trim();
      if (a && (name.includes(a) || a.includes(name))) {
        matches.push({ medicineName: item.medicineName, allergy });
      }
    });
  });
  return matches;
}

/**
 * Saves a prescription for a diagnosis (UC-09).
 * If a medicine matches an allergy, the doctor must give an override reason (A1).
 * @param {object} input - Validated prescription.
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<{prescription: object, warnings: object[]}>} Saved prescription and warnings.
 * @throws {ValidationError} No medicines.
 * @throws {ConflictError} Allergy match without an override reason.
 */
async function createPrescription(input, user) {
  if (!input.items || input.items.length === 0) {
    throw new ValidationError('Add at least one medicine');
  }
  const diagnosis = await Diagnosis.findById(input.diagnosisId);
  if (!diagnosis) {
    throw new NotFoundError('Diagnosis not found');
  }
  if (String(diagnosis.doctorId) !== String(user.doctorId)) {
    throw new ForbiddenError('Only the diagnosing doctor can prescribe for this visit');
  }
  const patient = await Patient.findById(diagnosis.patientId);
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  const warnings = findAllergyMatches(input.items, patient.allergies);
  if (warnings.length > 0 && !input.allergyOverrideReason) {
    const describe = (w) => `${w.medicineName} (allergy: ${w.allergy})`;
    const matches = warnings.map(describe);
    throw new ConflictError(
      `Allergy warning: ${matches.join(', ')}`,
      { warnings },
    );
  }
  const prescription = await Prescription.create({
    ...input,
    patientId: diagnosis.patientId,
    doctorId: user.doctorId,
    status: PRESCRIPTION_STATUS.ACTIVE,
  });
  await auditService.log('Prescription', prescription._id, 'CREATE', user.id, null, input);
  return { prescription, warnings };
}

/**
 * Cancels a prescription; it stays in history (UC-09 A2).
 * @param {string} id - Prescription ID.
 * @param {string} reason - Why.
 * @param {object} user - Logged-in doctor.
 * @returns {Promise<object>} Cancelled prescription.
 */
async function cancelPrescription(id, reason, user) {
  const prescription = await Prescription.findById(id);
  if (!prescription) {
    throw new NotFoundError('Prescription not found');
  }
  if (String(prescription.doctorId) !== String(user.doctorId)) {
    throw new ForbiddenError('Only the prescribing doctor can cancel it');
  }
  if (prescription.status === PRESCRIPTION_STATUS.CANCELLED) {
    throw new InvalidStatusError('Prescription is already cancelled');
  }
  prescription.status = PRESCRIPTION_STATUS.CANCELLED;
  prescription.cancelReason = reason;
  await prescription.save();
  await auditService.log('Prescription', id, 'CANCEL', user.id, null, { reason });
  return prescription;
}

/**
 * Gets a printable prescription with patient and doctor details.
 * @param {string} id - Prescription ID.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Prescription.
 */
async function getPrescription(id, user) {
  const prescription = await Prescription.findById(id)
    .populate('patientId', 'name patientNo dateOfBirth gender allergies')
    .populate('doctorId', 'name specialization qualification registrationNo')
    .populate('diagnosisId', 'diagnosisText chiefComplaint');
  if (!prescription) {
    throw new NotFoundError('Prescription not found');
  }
  if (user.role === ROLES.PATIENT
    && String(prescription.patientId._id) !== String(user.patientId)) {
    throw new ForbiddenError('You can only view your own prescriptions');
  }
  return prescription;
}

/**
 * Searches the medicine catalogue.
 * @param {string} [q] - Text to search for.
 * @returns {Promise<object[]>} Medicines.
 */
function searchMedicines(q) {
  if (!q) {
    return Medicine.find().sort({ genericName: 1 }).limit(100);
  }
  const pattern = new RegExp(escapeRegex(q), 'i');
  return Medicine.find({ $or: [{ genericName: pattern }, { brandName: pattern }] }).limit(20);
}

module.exports = {
  findAllergyMatches, createPrescription, cancelPrescription, getPrescription, searchMedicines,
};
