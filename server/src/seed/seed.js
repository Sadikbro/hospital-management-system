/**
 * Demo data: one account per role, doctors, patients, medicines, lab tests and
 * a few appointments. Run with `npm run seed` (resets the database) or it runs
 * automatically when the in-memory database starts.
 * @module seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const DoctorAvailability = require('../models/DoctorAvailability');
const Appointment = require('../models/Appointment');
const Diagnosis = require('../models/Diagnosis');
const Prescription = require('../models/Prescription');
const Medicine = require('../models/Medicine');
const LabTest = require('../models/LabTest');
const LabTestRequest = require('../models/LabTestRequest');
const Bill = require('../models/Bill');
const Payment = require('../models/Payment');
const AuditLog = require('../models/AuditLog');
const { hashPassword } = require('../services/auth.service');
const { hospitalToday } = require('../services/stats.service');
const { localDateTime, addDays } = require('../utils/time');
const {
  ROLES, APPOINTMENT_STATUS, LAB_STATUS, PRESCRIPTION_STATUS,
} = require('../utils/constants');

const DEMO_PASSWORD = 'password123';
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const DOCTORS = [
  {
    username: 'doctor', name: 'Dr. Ayesha Rahman', specialization: 'Medicine', department: 'Internal Medicine', qualification: 'MBBS, FCPS (Medicine)', registrationNo: 'BMDC-A-45121', consultationFee: 1000, start: '09:00', end: '13:00', days: ALL_DAYS,
  },
  {
    username: 'doctor2', name: 'Dr. Tanvir Hasan', specialization: 'Cardiology', department: 'Cardiology', qualification: 'MBBS, MD (Cardiology)', registrationNo: 'BMDC-A-38877', consultationFee: 1500, start: '15:00', end: '19:00', days: [0, 1, 2, 3, 4],
  },
  {
    username: 'doctor3', name: 'Dr. Nusrat Jahan', specialization: 'Pediatrics', department: 'Child Health', qualification: 'MBBS, DCH', registrationNo: 'BMDC-A-51290', consultationFee: 900, start: '10:00', end: '14:00', days: [6, 0, 1, 2, 3],
  },
  {
    username: 'doctor4', name: 'Dr. Mahmudul Karim', specialization: 'Orthopedics', department: 'Orthopedic Surgery', qualification: 'MBBS, MS (Ortho)', registrationNo: 'BMDC-A-29034', consultationFee: 1200, start: '16:00', end: '20:00', days: [6, 1, 3],
  },
];

const PATIENTS = [
  {
    name: 'Rahim Uddin', dateOfBirth: '1990-04-12', gender: 'Male', phone: '01711000001', address: 'House 12, Road 5, Dhanmondi, Dhaka', bloodGroup: 'B+', allergies: ['Penicillin'], emergencyContact: { name: 'Karima Begum', phone: '01711000099' },
  },
  {
    name: 'Fatema Akter', dateOfBirth: '1985-09-30', gender: 'Female', phone: '01811000002', address: 'Bashundhara R/A, Dhaka', bloodGroup: 'O+', allergies: [], emergencyContact: { name: 'Jamal Hossain', phone: '01811000098' },
  },
  {
    name: 'Sabbir Ahmed', dateOfBirth: '2001-01-05', gender: 'Male', phone: '01911000003', address: 'Mirpur 10, Dhaka', bloodGroup: 'A+', allergies: ['Sulfa'], emergencyContact: { name: 'Rokeya Ahmed', phone: '01911000097' },
  },
  {
    name: 'Nadia Islam', dateOfBirth: '1978-07-21', gender: 'Female', phone: '01611000004', address: 'Uttara Sector 7, Dhaka', bloodGroup: 'AB+', allergies: [], emergencyContact: { name: 'Shafiq Islam', phone: '01611000096' },
  },
  {
    name: 'Arif Chowdhury', dateOfBirth: '1995-12-02', gender: 'Male', phone: '01511000005', address: 'Gulshan 2, Dhaka', bloodGroup: 'O-', allergies: ['Aspirin'], emergencyContact: { name: 'Lima Chowdhury', phone: '01511000095' },
  },
];

const MEDICINES = [
  ['Paracetamol', 'Napa', '500 mg', 'Tablet'],
  ['Amoxicillin', 'Moxacil', '500 mg', 'Capsule'],
  ['Azithromycin', 'Zimax', '500 mg', 'Tablet'],
  ['Omeprazole', 'Seclo', '20 mg', 'Capsule'],
  ['Cetirizine', 'Alatrol', '10 mg', 'Tablet'],
  ['Metformin', 'Comet', '500 mg', 'Tablet'],
  ['Amlodipine', 'Amdocal', '5 mg', 'Tablet'],
  ['Salbutamol', 'Ventolin', '100 mcg', 'Inhaler'],
  ['Ibuprofen', 'Profen', '400 mg', 'Tablet'],
  ['Phenoxymethylpenicillin', 'Penvik', '250 mg', 'Tablet'],
].map(([genericName, brandName, strength, form]) => ({
  genericName, brandName, strength, form,
}));

const LAB_TESTS = [
  {
    testName: 'Complete Blood Count (Hemoglobin)', sampleType: 'Blood', price: 400, unit: 'g/dL', referenceRange: { min: 12, max: 17.5, text: '12 - 17.5 g/dL' },
  },
  {
    testName: 'Fasting Blood Sugar', sampleType: 'Blood', price: 200, unit: 'mmol/L', referenceRange: { min: 3.9, max: 5.6, text: '3.9 - 5.6 mmol/L' },
  },
  {
    testName: 'Serum Creatinine', sampleType: 'Blood', price: 350, unit: 'mg/dL', referenceRange: { min: 0.6, max: 1.3, text: '0.6 - 1.3 mg/dL' },
  },
  {
    testName: 'Lipid Profile (Total Cholesterol)', sampleType: 'Blood', price: 900, unit: 'mg/dL', referenceRange: { min: 0, max: 200, text: '< 200 mg/dL' },
  },
  {
    testName: 'Urine Routine Examination', sampleType: 'Urine', price: 250, unit: '', referenceRange: { min: null, max: null, text: 'Normal' },
  },
  {
    testName: 'Chest X-Ray (PA view)', sampleType: 'Imaging', price: 600, unit: '', referenceRange: { min: null, max: null, text: 'No abnormality' },
  },
];

const ALL_MODELS = [User, Patient, Doctor, DoctorAvailability, Appointment, Diagnosis,
  Prescription, Medicine, LabTest, LabTestRequest, Bill, Payment, AuditLog];

/**
 * Creates a user with the demo password.
 * @param {string} username - Username.
 * @param {string} name - Display name.
 * @param {string} role - Role.
 * @param {object} [links] - patientId or doctorId.
 * @returns {Promise<object>} User.
 */
async function makeUser(username, name, role, links = {}) {
  return User.create({
    username, name, role, passwordHash: await hashPassword(DEMO_PASSWORD), ...links,
  });
}

/**
 * Creates doctors, their logins and availability.
 * @returns {Promise<object[]>} Doctors.
 */
async function seedDoctors() {
  return Promise.all(DOCTORS.map(async (d) => {
    const user = await makeUser(d.username, d.name, ROLES.DOCTOR);
    const doctor = await Doctor.create({
      userId: user._id,
      name: d.name,
      specialization: d.specialization,
      department: d.department,
      qualification: d.qualification,
      registrationNo: d.registrationNo,
      consultationFee: d.consultationFee,
    });
    user.doctorId = doctor._id;
    await user.save();
    await DoctorAvailability.insertMany(d.days.map((day) => ({
      doctorId: doctor._id, dayOfWeek: day, startTime: d.start, endTime: d.end, slotMinutes: 15,
    })));
    return doctor;
  }));
}

/**
 * Creates appointments for today plus one finished visit with a diagnosis,
 * prescription and completed lab test, so every screen has data.
 * @param {object[]} doctors - Seeded doctors.
 * @param {object[]} patients - Seeded patients.
 * @param {object[]} tests - Seeded lab tests.
 */
async function seedVisits(doctors, patients, tests) {
  const today = hospitalToday();
  const yesterday = addDays(today, -1);
  const [drAyesha] = doctors;
  const visit = (n, p, d, date, time, status, reason) => ({
    appointmentNo: `A-${String(n).padStart(5, '0')}`,
    patientId: p._id,
    doctorId: d._id,
    dateTime: localDateTime(date, time),
    status,
    reason,
  });
  const appts = await Appointment.insertMany([
    visit(1, patients[1], drAyesha, yesterday, '10:00', APPOINTMENT_STATUS.COMPLETED, 'Fever and cough'),
    visit(2, patients[0], drAyesha, today, '09:00', APPOINTMENT_STATUS.CHECKED_IN, 'Sore throat for 3 days'),
    visit(3, patients[2], drAyesha, today, '09:30', APPOINTMENT_STATUS.CONFIRMED, 'Headache and dizziness'),
    visit(4, patients[3], drAyesha, today, '10:15', APPOINTMENT_STATUS.CONFIRMED, 'Follow-up: blood sugar'),
    visit(5, patients[4], drAyesha, today, '11:00', APPOINTMENT_STATUS.CONFIRMED, 'Back pain'),
    visit(6, patients[0], doctors[1], addDays(today, 2), '15:30', APPOINTMENT_STATUS.CONFIRMED, 'Chest discomfort on exertion'),
  ]);
  const diagnosis = await Diagnosis.create({
    patientId: patients[1]._id,
    doctorId: drAyesha._id,
    appointmentId: appts[0]._id,
    chiefComplaint: 'Fever and dry cough for 4 days',
    symptoms: 'Fever up to 101 F, dry cough, body ache',
    findings: 'Throat congested, chest clear',
    diagnosisText: 'Acute upper respiratory tract infection',
    icd10Code: 'J06.9',
    vitals: {
      temperatureC: 38.3, bloodPressure: '118/76', pulseBpm: 92, weightKg: 61, heightCm: 158,
    },
  });
  await Prescription.create({
    patientId: patients[1]._id,
    doctorId: drAyesha._id,
    diagnosisId: diagnosis._id,
    items: [
      {
        medicineName: 'Paracetamol', strength: '500 mg', form: 'Tablet', dose: '1 tablet', frequency: '3 times daily', durationDays: 5, instructions: 'After meals',
      },
      {
        medicineName: 'Cetirizine', strength: '10 mg', form: 'Tablet', dose: '1 tablet', frequency: 'At night', durationDays: 7, instructions: '',
      },
    ],
    advice: 'Drink plenty of water and rest.',
    status: PRESCRIPTION_STATUS.ACTIVE,
  });
  await LabTestRequest.insertMany([
    {
      patientId: patients[1]._id,
      doctorId: drAyesha._id,
      diagnosisId: diagnosis._id,
      testId: tests[0]._id,
      reason: 'Rule out anaemia',
      status: LAB_STATUS.COMPLETED,
      result: {
        resultValue: '11.2', unit: 'g/dL', remarks: 'Mild anaemia', isAbnormal: true, verifiedAt: new Date(),
      },
    },
    {
      patientId: patients[1]._id, doctorId: drAyesha._id, diagnosisId: diagnosis._id, testId: tests[1]._id, reason: 'Screen for diabetes', status: LAB_STATUS.REQUESTED, urgency: 'URGENT',
    },
    {
      patientId: patients[3]._id, doctorId: drAyesha._id, testId: tests[3]._id, reason: 'Routine cardiac risk check', status: LAB_STATUS.SAMPLE_COLLECTED,
    },
  ]);
}

/**
 * Loads all demo data.
 * @param {object} [options] - Options.
 * @param {boolean} [options.reset=false] - Delete existing data first.
 * @returns {Promise<boolean>} True if data was loaded, false if skipped.
 */
async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all(ALL_MODELS.map((M) => M.deleteMany({})));
  } else if (await User.countDocuments() > 0) {
    return false;
  }
  await Promise.all(ALL_MODELS.map((M) => M.init()));
  await makeUser('admin', 'System Administrator', ROLES.ADMIN);
  await makeUser('reception', 'Shirin Sultana', ROLES.RECEPTIONIST);
  await makeUser('labtech', 'Kamrul Islam', ROLES.LAB_TECH);
  await makeUser('billing', 'Rafiq Ahmed', ROLES.BILLING);
  const doctors = await seedDoctors();
  const patients = [];
  // Sequential so Patient IDs follow the list order.
  // eslint-disable-next-line no-restricted-syntax
  for (const [i, p] of PATIENTS.entries()) {
    // eslint-disable-next-line no-await-in-loop
    patients.push(await Patient.create({ ...p, patientNo: `P-${String(i + 1).padStart(5, '0')}` }));
  }
  const patientUser = await makeUser('patient', patients[0].name, ROLES.PATIENT, { patientId: patients[0]._id });
  patients[0].userId = patientUser._id;
  await patients[0].save();
  await Medicine.insertMany(MEDICINES);
  const tests = await LabTest.insertMany(LAB_TESTS);
  await seedVisits(doctors, patients, tests);
  return true;
}

if (require.main === module) {
  // eslint-disable-next-line global-require
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB()
    .then(({ inMemory }) => {
      if (inMemory) {
        console.log('MONGO_URI is empty: the in-memory database seeds itself on `npm start`.');
        return false;
      }
      return seedDatabase({ reset: true });
    })
    .then((done) => console.log(done ? 'Demo data loaded.' : 'Nothing to do.'))
    .catch((err) => console.error(err))
    .finally(() => disconnectDB().then(() => mongoose.disconnect()));
}

module.exports = { seedDatabase, DEMO_PASSWORD };
