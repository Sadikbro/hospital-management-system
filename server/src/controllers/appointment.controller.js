/**
 * HTTP handlers for appointments and the doctor schedule (F-05, F-06, F-07).
 * @module controllers/appointment
 */
const appointmentService = require('../services/appointment.service');
const scheduleService = require('../services/schedule.service');

/** GET /api/appointments?date=&doctorId=&patientId=&status= */
exports.list = async (req, res) => {
  res.json(await appointmentService.listAppointments(req.query, req.user));
};

/** POST /api/appointments */
exports.book = async (req, res) => {
  res.status(201).json(await appointmentService.bookAppointment(req.body, req.user));
};

/** PATCH /api/appointments/:id/reschedule */
exports.reschedule = async (req, res) => {
  res.json(await appointmentService.rescheduleAppointment(req.params.id, req.body, req.user));
};

/** PATCH /api/appointments/:id/cancel */
exports.cancel = async (req, res) => {
  res.json(await appointmentService.cancelAppointment(req.params.id, req.body.reason, req.user));
};

/** GET /api/appointments/schedule: the logged-in doctor's schedule. */
exports.schedule = async (req, res) => {
  res.json(await scheduleService.getSchedule(req.query, req.user));
};

/** PATCH /api/appointments/:id/status: Checked-in or No-show. */
exports.updateStatus = async (req, res) => {
  res.json(await scheduleService.updateVisitStatus(req.params.id, req.body.status, req.user));
};
