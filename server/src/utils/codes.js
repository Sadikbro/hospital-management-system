/**
 * Generates short readable IDs such as P-00012 for patients and receipts.
 * @module utils/codes
 */

/**
 * Builds a readable code from a prefix and a running number.
 * @param {string} prefix - Code prefix, for example "P".
 * @param {number} n - Running number (1 or more).
 * @returns {string} Code such as "P-00012".
 */
function makeCode(prefix, n) {
  return `${prefix}-${String(n).padStart(5, '0')}`;
}

/**
 * Gets the next code for a Mongoose model by counting its documents.
 * @param {object} Model - Model to count.
 * @param {string} prefix - Code prefix.
 * @returns {Promise<string>} The next code.
 */
async function nextCode(Model, prefix) {
  const count = await Model.countDocuments();
  return makeCode(prefix, count + 1);
}

module.exports = { makeCode, nextCode };
