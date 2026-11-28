/**
 * Writes audit entries for changes to medical records (NFR 6.5).
 * @module services/audit
 */
const AuditLog = require('../models/AuditLog');

/**
 * Saves one audit entry.
 * @param {string} entityName - Model name, for example "Diagnosis".
 * @param {string} recordId - ID of the changed record.
 * @param {string} action - CREATE, UPDATE, AMEND, CANCEL and so on.
 * @param {string} userId - Who made the change.
 * @param {object} [oldValue] - Value before the change.
 * @param {object} [newValue] - Value after the change.
 * @returns {Promise<object>} The saved entry.
 */
async function log(entityName, recordId, action, userId, oldValue = null, newValue = null) {
  return AuditLog.create({
    entityName, recordId: String(recordId), action, userId, oldValue, newValue,
  });
}

/**
 * Lists audit entries for one record, newest first.
 * @param {string} entityName - Model name.
 * @param {string} recordId - Record ID.
 * @returns {Promise<object[]>} Entries.
 */
async function listFor(entityName, recordId) {
  return AuditLog.find({ entityName, recordId: String(recordId) }).sort({ timestamp: -1 });
}

module.exports = { log, listFor };
