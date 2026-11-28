/**
 * A doctor's request for one lab test, with its result embedded once entered
 * (Module D, F-10/F-11). LabTestResult from the SRS is the `result` sub-document.
 * @module models/LabTestRequest
 */
const mongoose = require('mongoose');
const { LAB_STATUS, URGENCY } = require('../utils/constants');

const resultSchema = new mongoose.Schema({
  resultValue: { type: String, required: true },
  unit: { type: String, default: '' },
  remarks: { type: String, default: '' },
  isAbnormal: { type: Boolean, default: false },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null },
}, { _id: false });

const labTestRequestSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true,
  },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  diagnosisId: { type: mongoose.Schema.Types.ObjectId, ref: 'Diagnosis', default: null },
  testId: { type: mongoose.Schema.Types.ObjectId, ref: 'LabTest', required: true },
  reason: { type: String, required: true },
  urgency: { type: String, enum: Object.values(URGENCY), default: URGENCY.ROUTINE },
  status: { type: String, enum: Object.values(LAB_STATUS), default: LAB_STATUS.REQUESTED },
  rejectReason: { type: String, default: '' },
  result: { type: resultSchema, default: null },
  billId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', default: null },
  requestDate: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('LabTestRequest', labTestRequestSchema);
