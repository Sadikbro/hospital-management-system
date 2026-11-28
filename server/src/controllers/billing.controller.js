/**
 * HTTP handlers for bills and payments (F-12).
 * @module controllers/billing
 */
const billingService = require('../services/billing.service');

/** GET /api/bills?patientId=&status= */
exports.list = async (req, res) => {
  res.json(await billingService.listBills(req.query, req.user));
};

/** GET /api/bills/unbilled/:patientId: preview of lines for a new bill. */
exports.unbilled = async (req, res) => {
  res.json(await billingService.getUnbilledItems(req.params.patientId));
};

/** POST /api/bills */
exports.generate = async (req, res) => {
  res.status(201).json(await billingService.generateBill(req.body, req.user));
};

/** GET /api/bills/:id */
exports.get = async (req, res) => {
  res.json(await billingService.getBill(req.params.id, req.user));
};

/** PATCH /api/bills/:id/discount */
exports.discount = async (req, res) => {
  res.json(await billingService.applyDiscount(req.params.id, req.body.discount, req.user));
};

/** POST /api/bills/:id/payments */
exports.pay = async (req, res) => {
  res.status(201).json(await billingService.recordPayment(req.params.id, req.body, req.user));
};
