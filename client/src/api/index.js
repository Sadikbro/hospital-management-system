/**
 * All API calls, grouped by module (Coding Standard Rule 8: API calls live in src/api).
 * @module api
 */
import client, { data } from './client';

/** F-01 login and dashboard. */
export const authApi = {
  login: (username, password) => data(client.post('/auth/login', { username, password })),
  register: (body) => data(client.post('/auth/register', body)),
  me: () => data(client.get('/auth/me')),
  summary: () => data(client.get('/auth/summary')),
};

/** F-02 patients. */
export const patientApi = {
  search: (q) => data(client.get('/patients', { params: { q } })),
  create: (body) => data(client.post('/patients', body)),
  get: (id) => data(client.get(`/patients/${id}`)),
  update: (id, body) => data(client.patch(`/patients/${id}`, body)),
  history: (id) => data(client.get(`/patients/${id}/history`)),
};

/** F-03, F-04 doctors and slots. */
export const doctorApi = {
  list: (params) => data(client.get('/doctors', { params })),
  specializations: () => data(client.get('/doctors/specializations')),
  create: (body) => data(client.post('/doctors', body)),
  update: (id, body) => data(client.patch(`/doctors/${id}`, body)),
  slots: (id, date) => data(client.get(`/doctors/${id}/slots`, { params: { date } })),
};

/** F-05, F-06, F-07 appointments. */
export const appointmentApi = {
  list: (params) => data(client.get('/appointments', { params })),
  schedule: (params) => data(client.get('/appointments/schedule', { params })),
  book: (body) => data(client.post('/appointments', body)),
  reschedule: (id, body) => data(client.patch(`/appointments/${id}/reschedule`, body)),
  cancel: (id, reason) => data(client.patch(`/appointments/${id}/cancel`, { reason })),
  setStatus: (id, status) => data(client.patch(`/appointments/${id}/status`, { status })),
};

/** F-08 diagnosis. */
export const diagnosisApi = {
  save: (body) => data(client.post('/diagnoses', body)),
  byAppointment: (appointmentId) => data(client.get(`/diagnoses/by-appointment/${appointmentId}`)),
};

/** F-09 prescriptions. */
export const prescriptionApi = {
  create: (body) => data(client.post('/prescriptions', body)),
  get: (id) => data(client.get(`/prescriptions/${id}`)),
  cancel: (id, reason) => data(client.patch(`/prescriptions/${id}/cancel`, { reason })),
  medicines: (q) => data(client.get('/prescriptions/medicines', { params: { q } })),
};

/** F-10, F-11 lab. */
export const labApi = {
  tests: () => data(client.get('/lab/tests')),
  list: (params) => data(client.get('/lab/requests', { params })),
  request: (body) => data(client.post('/lab/requests', body)),
  cancel: (id) => data(client.patch(`/lab/requests/${id}/cancel`)),
  setStatus: (id, status) => data(client.patch(`/lab/requests/${id}/status`, { status })),
  enterResult: (id, body) => data(client.put(`/lab/requests/${id}/result`, body)),
  verify: (id) => data(client.patch(`/lab/requests/${id}/verify`)),
  reject: (id, reason) => data(client.patch(`/lab/requests/${id}/reject`, { reason })),
};

/** F-12 billing. */
export const billingApi = {
  list: (params) => data(client.get('/bills', { params })),
  unbilled: (patientId) => data(client.get(`/bills/unbilled/${patientId}`)),
  generate: (body) => data(client.post('/bills', body)),
  get: (id) => data(client.get(`/bills/${id}`)),
  discount: (id, discount) => data(client.patch(`/bills/${id}/discount`, { discount })),
  pay: (id, body) => data(client.post(`/bills/${id}/payments`, body)),
};
