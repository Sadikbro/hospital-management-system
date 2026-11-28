/**
 * A payment made against a bill (Module D, F-12).
 * @module models/Payment
 */
const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../utils/constants');

const paymentSchema = new mongoose.Schema({
  billId: {
    type: mongoose.Schema.Types.ObjectId, ref: 'Bill', required: true, index: true,
  },
  amount: { type: Number, min: 0.01, required: true },
  method: { type: String, enum: PAYMENT_METHODS, required: true },
  receiptNo: { type: String, unique: true },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  paidAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Payment', paymentSchema);
