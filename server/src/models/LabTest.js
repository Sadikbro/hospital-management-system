/**
 * Laboratory test catalogue (Module D, F-10).
 * @module models/LabTest
 */
const mongoose = require('mongoose');

const labTestSchema = new mongoose.Schema({
  testName: { type: String, required: true, unique: true },
  sampleType: { type: String, default: 'Blood' },
  price: { type: Number, min: 0, required: true },
  unit: { type: String, default: '' },
  referenceRange: {
    min: { type: Number, default: null },
    max: { type: Number, default: null },
    text: { type: String, default: '' },
  },
});

module.exports = mongoose.model('LabTest', labTestSchema);
