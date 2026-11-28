/**
 * Audit trail of changes to medical records (shared, NFR 6.5).
 * @module models/AuditLog
 */
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  entityName: { type: String, required: true },
  recordId: { type: String, required: true },
  action: { type: String, required: true },
  oldValue: { type: Object, default: null },
  newValue: { type: Object, default: null },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
