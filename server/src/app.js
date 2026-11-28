/**
 * Builds the Express application: middleware, routes and error handling.
 * @module app
 */
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');
const { NotFoundError } = require('./utils/errors');
const authRoutes = require('./routes/auth.routes');
const patientRoutes = require('./routes/patient.routes');
const doctorRoutes = require('./routes/doctor.routes');
const appointmentRoutes = require('./routes/appointment.routes');
const { diagnosisRouter, prescriptionRouter } = require('./routes/clinical.routes');
const labRoutes = require('./routes/lab.routes');
const billingRoutes = require('./routes/billing.routes');

/**
 * Creates the app. Kept separate from server.js so tests can import it without a port.
 * @returns {object} Configured app.
 */
function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/patients', patientRoutes);
  app.use('/api/doctors', doctorRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/diagnoses', diagnosisRouter);
  app.use('/api/prescriptions', prescriptionRouter);
  app.use('/api/lab', labRoutes);
  app.use('/api/bills', billingRoutes);

  app.use('/api', (req, res, next) => next(new NotFoundError('API route not found')));
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
