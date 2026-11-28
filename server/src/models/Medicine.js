/**
 * Medicine catalogue used for prescription look-up (Module C, F-09).
 * @module models/Medicine
 */
const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  genericName: { type: String, required: true },
  brandName: { type: String, default: '' },
  strength: { type: String, default: '' },
  form: { type: String, default: 'Tablet' },
});

module.exports = mongoose.model('Medicine', medicineSchema);
