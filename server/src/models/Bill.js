/**
 * Patient bill (Module D, F-12).
 * @module models/Bill
 */
const mongoose = require('mongoose');
const { BILL_STATUS } = require('../utils/constants');

const billItemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  amount: { type: Number, min: 0, required: true },
  refType: { type: String, enum: ['Appointment', 'LabTestRequest', 'Other'], default: 'Other' },
  refId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { _id: false });

const billSchema = new mongoose.Schema({
  billNo: { type: String, unique: true },
  patientId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true,
  },
  items: { type: [billItemSchema], default: [] },
  subtotal: { type: Number, min: 0, required: true },
  discount: { type: Number, min: 0, default: 0 },
  total: { type: Number, min: 0, required: true },
  paid: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: Object.values(BILL_STATUS), default: BILL_STATUS.GENERATED },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

billSchema.virtual('balance').get(function getBalance() {
  return Math.max(0, this.total - this.paid);
});
billSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Bill', billSchema);
