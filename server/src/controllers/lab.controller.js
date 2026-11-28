/**
 * HTTP handlers for lab tests (F-10, F-11).
 * @module controllers/lab
 */
const labService = require('../services/lab.service');

/** GET /api/lab/tests */
exports.catalog = async (req, res) => {
  res.json(await labService.listCatalog());
};

/** GET /api/lab/requests?status=&patientId= */
exports.list = async (req, res) => {
  res.json(await labService.listRequests(req.query, req.user));
};

/** POST /api/lab/requests */
exports.request = async (req, res) => {
  res.status(201).json(await labService.requestTests(req.body, req.user));
};

/** PATCH /api/lab/requests/:id/cancel */
exports.cancel = async (req, res) => {
  res.json(await labService.cancelRequest(req.params.id, req.user));
};

/** PATCH /api/lab/requests/:id/status */
exports.updateStatus = async (req, res) => {
  res.json(await labService.updateStatus(req.params.id, req.body.status, req.user));
};

/** PUT /api/lab/requests/:id/result */
exports.enterResult = async (req, res) => {
  res.json(await labService.enterResult(req.params.id, req.body, req.user));
};

/** PATCH /api/lab/requests/:id/verify */
exports.verify = async (req, res) => {
  res.json(await labService.verifyResult(req.params.id, req.user));
};

/** PATCH /api/lab/requests/:id/reject */
exports.reject = async (req, res) => {
  res.json(await labService.rejectSample(req.params.id, req.body.reason, req.user));
};
