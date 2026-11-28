/**
 * Bills and payments (Module D, F-12).
 * @module services/billing
 */
const Bill = require('../models/Bill');
const Payment = require('../models/Payment');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const LabTestRequest = require('../models/LabTestRequest');
const { nextCode } = require('../utils/codes');
const {
  BILL_STATUS, APPOINTMENT_STATUS, LAB_STATUS, ROLES,
} = require('../utils/constants');
const {
  NotFoundError, ValidationError, InvalidStatusError, ForbiddenError,
} = require('../utils/errors');

/**
 * Rounds money to 2 decimals.
 * @param {number} n - Amount.
 * @returns {number} Rounded amount.
 */
const money = (n) => Math.round(n * 100) / 100;

/**
 * Pure function: subtotal and total of bill lines after a discount.
 * @param {Array<{amount: number}>} items - Bill lines.
 * @param {number} [discount=0] - Discount amount.
 * @returns {{subtotal: number, discount: number, total: number}} Totals.
 * @throws {ValidationError} Negative discount or discount larger than the subtotal.
 */
function calculateTotals(items, discount = 0) {
  const subtotal = money(items.reduce((sum, item) => sum + item.amount, 0));
  if (discount < 0 || discount > subtotal) {
    throw new ValidationError('Discount must be between 0 and the subtotal');
  }
  return { subtotal, discount: money(discount), total: money(subtotal - discount) };
}

/**
 * Pure function: bill status from total and amount paid (bill state diagram).
 * @param {number} total - Bill total.
 * @param {number} paid - Amount paid so far.
 * @returns {string} UNPAID, PARTIALLY_PAID or PAID.
 */
function statusFor(total, paid) {
  if (paid <= 0) {
    return total === 0 ? BILL_STATUS.PAID : BILL_STATUS.UNPAID;
  }
  return paid >= total ? BILL_STATUS.PAID : BILL_STATUS.PARTIALLY_PAID;
}

/**
 * Finds completed visits and lab tests that are not billed yet (UC-12 step 2).
 * @param {string} patientId - Patient ID.
 * @returns {Promise<object[]>} Bill lines with refType and refId.
 */
async function getUnbilledItems(patientId) {
  const [visits, labs] = await Promise.all([
    Appointment.find({ patientId, status: APPOINTMENT_STATUS.COMPLETED, billId: null })
      .populate('doctorId', 'name consultationFee'),
    LabTestRequest.find({ patientId, status: LAB_STATUS.COMPLETED, billId: null })
      .populate('testId', 'testName price'),
  ]);
  return [
    ...visits.map((v) => ({
      description: `Consultation: ${v.doctorId ? v.doctorId.name : 'Doctor'} (${v.appointmentNo})`,
      amount: v.doctorId ? v.doctorId.consultationFee : 0,
      refType: 'Appointment',
      refId: v._id,
    })),
    ...labs.map((l) => ({
      description: `Lab test: ${l.testId.testName}`,
      amount: l.testId.price,
      refType: 'LabTestRequest',
      refId: l._id,
    })),
  ];
}

/**
 * Builds and issues a bill from unbilled services plus any extra lines (UC-12).
 * @param {{patientId: string, discount: number, extraItems: object[]}} input - Validated input.
 * @param {object} user - Logged-in billing officer.
 * @returns {Promise<object>} The issued bill (status UNPAID, or PAID if the total is 0).
 * @throws {ValidationError} Nothing to bill.
 */
async function generateBill({ patientId, discount = 0, extraItems = [] }, user) {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw new NotFoundError('Patient not found');
  }
  const items = [
    ...(await getUnbilledItems(patientId)),
    ...extraItems.map((e) => ({ ...e, refType: 'Other' })),
  ];
  if (items.length === 0) {
    throw new ValidationError('There are no completed services to bill for this patient');
  }
  const totals = calculateTotals(items, discount);
  const bill = await Bill.create({
    billNo: await nextCode(Bill, 'B'),
    patientId,
    items,
    ...totals,
    status: statusFor(totals.total, 0),
    createdBy: user.id,
  });
  const byType = (type) => items.filter((i) => i.refType === type).map((i) => i.refId);
  await Promise.all([
    Appointment.updateMany({ _id: { $in: byType('Appointment') } }, { billId: bill._id }),
    LabTestRequest.updateMany({ _id: { $in: byType('LabTestRequest') } }, { billId: bill._id }),
  ]);
  return bill;
}

/**
 * Loads a bill and checks patient access.
 * @param {string} id - Bill ID.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object>} Bill.
 */
async function loadBill(id, user) {
  const bill = await Bill.findById(id);
  if (!bill) {
    throw new NotFoundError('Bill not found');
  }
  if (user.role === ROLES.PATIENT && String(bill.patientId) !== String(user.patientId)) {
    throw new ForbiddenError('You can only view your own bills');
  }
  return bill;
}

/**
 * Applies an authorized discount before payment (UC-12 A2).
 * @param {string} id - Bill ID.
 * @param {number} discount - New discount amount.
 * @param {object} user - Logged-in billing officer.
 * @returns {Promise<object>} Updated bill.
 */
async function applyDiscount(id, discount, user) {
  const bill = await loadBill(id, user);
  if (bill.paid > 0) {
    throw new InvalidStatusError('A discount cannot be changed after a payment is made');
  }
  const totals = calculateTotals(bill.items, discount);
  Object.assign(bill, totals, { status: statusFor(totals.total, 0) });
  await bill.save();
  return bill;
}

/**
 * Records a payment, updates the status and issues a receipt (UC-12 steps 3-4, A1).
 * @param {string} billId - Bill ID.
 * @param {{amount: number, method: string}} input - Payment.
 * @param {object} user - Logged-in billing officer.
 * @returns {Promise<{bill: object, payment: object}>} Updated bill and receipt.
 * @throws {InvalidStatusError} Bill is already paid.
 * @throws {ValidationError} Amount larger than the balance.
 */
async function recordPayment(billId, { amount, method }, user) {
  const bill = await loadBill(billId, user);
  if (bill.status === BILL_STATUS.PAID) {
    throw new InvalidStatusError('This bill is already paid');
  }
  const balance = money(bill.total - bill.paid);
  if (amount <= 0 || amount > balance) {
    throw new ValidationError(`Amount must be more than 0 and at most the balance (${balance})`);
  }
  const payment = await Payment.create({
    billId, amount: money(amount), method, receiptNo: await nextCode(Payment, 'R'), receivedBy: user.id,
  });
  bill.paid = money(bill.paid + amount);
  bill.status = statusFor(bill.total, bill.paid);
  await bill.save();
  return { bill, payment };
}

/**
 * Lists bills, optionally for one patient or status. Patients see only theirs.
 * @param {object} filters - patientId, status.
 * @param {object} user - Logged-in user.
 * @returns {Promise<object[]>} Bills, newest first.
 */
function listBills(filters, user) {
  const query = {};
  if (filters.patientId) {
    query.patientId = String(filters.patientId);
  }
  if (filters.status) {
    query.status = String(filters.status);
  }
  if (user.role === ROLES.PATIENT) {
    query.patientId = user.patientId;
  }
  return Bill.find(query).populate('patientId', 'name patientNo phone').sort({ createdAt: -1 });
}

/**
 * One bill with its payments, for the receipt.
 * @param {string} id - Bill ID.
 * @param {object} user - Logged-in user.
 * @returns {Promise<{bill: object, payments: object[]}>} Bill and payments.
 */
async function getBill(id, user) {
  await loadBill(id, user);
  const [bill, payments] = await Promise.all([
    Bill.findById(id).populate('patientId', 'name patientNo phone address'),
    Payment.find({ billId: id }).sort({ paidAt: 1 }),
  ]);
  return { bill, payments };
}

module.exports = {
  calculateTotals,
  statusFor,
  getUnbilledItems,
  generateBill,
  applyDiscount,
  recordPayment,
  listBills,
  getBill,
};
