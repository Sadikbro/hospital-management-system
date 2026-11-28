/**
 * HTTP handlers for doctors and their availability (F-03, F-04).
 * @module controllers/doctor
 */
const doctorService = require('../services/doctor.service');
const availabilityService = require('../services/availability.service');
const { ROLES } = require('../utils/constants');

/** GET /api/doctors?q=&specialization=&all= */
exports.list = async (req, res) => {
  res.json(await doctorService.listDoctors({
    q: req.query.q,
    specialization: req.query.specialization,
    includeInactive: req.user.role === ROLES.ADMIN && req.query.all === 'true',
  }));
};

/** GET /api/doctors/specializations */
exports.specializations = async (req, res) => {
  res.json(await doctorService.listSpecializations());
};

/** POST /api/doctors */
exports.create = async (req, res) => {
  res.status(201).json(await doctorService.createDoctor(req.body));
};

/** GET /api/doctors/:id */
exports.get = async (req, res) => {
  res.json(await doctorService.getDoctor(req.params.id));
};

/** PATCH /api/doctors/:id */
exports.update = async (req, res) => {
  res.json(await doctorService.updateDoctor(req.params.id, req.body));
};

/** GET /api/doctors/:id/slots?date=YYYY-MM-DD */
exports.slots = async (req, res) => {
  res.json(await availabilityService.getAvailability(req.params.id, req.query.date));
};
