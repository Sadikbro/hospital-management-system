/**
 * End-to-end API test: runs the real Express app against an in-memory MongoDB
 * and walks one patient through the whole hospital visit (F-01 to F-12).
 * Slower than the unit tests because it starts a database.
 */
const request = require('supertest');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/seed/seed');
const createApp = require('../src/app');
const { hospitalToday } = require('../src/services/stats.service');
const { addDays } = require('../src/utils/time');

jest.setTimeout(120000);
process.env.JWT_SECRET = 'test-secret';
delete process.env.MONGO_URI;

let app;
const tokens = {};

/**
 * Logs in and remembers the token.
 * @param {string} username - Demo username.
 * @returns {Promise<string>} Token.
 */
async function loginAs(username) {
  const res = await request(app).post('/api/auth/login').send({ username, password: 'password123' });
  expect(res.status).toBe(200);
  tokens[username] = res.body.token;
  return res.body.token;
}

const as = (username) => ({ Authorization: `Bearer ${tokens[username]}` });

beforeAll(async () => {
  await connectDB();
  await seedDatabase({ reset: true });
  app = createApp();
  await Promise.all(['admin', 'reception', 'doctor', 'labtech', 'billing', 'patient'].map(loginAs));
});

afterAll(() => disconnectDB());

test('rejects a wrong password with 401', async () => {
  const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrongpass' });
  expect(res.status).toBe(401);
});

test('blocks a patient from the doctor-only schedule (403)', async () => {
  const res = await request(app).get('/api/appointments/schedule').set(as('patient'));
  expect(res.status).toBe(403);
});

test('full visit: register, book, check in, diagnose, prescribe, lab, bill, pay', async () => {
  // F-02 register
  const reg = await request(app).post('/api/patients').set(as('reception')).send({
    name: 'Test Patient', dateOfBirth: '1999-05-05', gender: 'Female', phone: '01799999999', allergies: ['Penicillin'],
  });
  expect(reg.status).toBe(201);
  const patientId = reg.body._id;

  // F-02 duplicate
  const dup = await request(app).post('/api/patients').set(as('reception')).send({
    name: 'Test Patient', dateOfBirth: '1999-05-05', gender: 'Female', phone: '01799999999',
  });
  expect(dup.status).toBe(409);

  // F-04 slots
  const doctors = await request(app).get('/api/doctors?q=Ayesha').set(as('reception'));
  const doctorId = doctors.body[0]._id;
  const date = addDays(hospitalToday(), 1);
  const slots = await request(app).get(`/api/doctors/${doctorId}/slots?date=${date}`).set(as('reception'));
  expect(slots.body.slots.length).toBeGreaterThan(0);
  const time = slots.body.slots[0];

  // F-05 book, and the same slot cannot be booked twice
  const book = await request(app).post('/api/appointments').set(as('reception')).send({
    patientId, doctorId, date, time, reason: 'Fever',
  });
  expect(book.status).toBe(201);
  const again = await request(app).post('/api/appointments').set(as('reception')).send({
    patientId, doctorId, date, time,
  });
  expect(again.status).toBe(409);
  const apptId = book.body._id;

  // F-07 check in
  const checkIn = await request(app).patch(`/api/appointments/${apptId}/status`).set(as('doctor')).send({ status: 'CHECKED_IN' });
  expect(checkIn.body.status).toBe('CHECKED_IN');

  // F-08 diagnosis: out-of-range temperature is rejected, valid one is saved
  const bad = await request(app).post('/api/diagnoses').set(as('doctor')).send({
    patientId, appointmentId: apptId, chiefComplaint: 'Fever', diagnosisText: 'Viral fever', vitals: { temperatureC: 50 },
  });
  expect(bad.status).toBe(400);
  const dx = await request(app).post('/api/diagnoses').set(as('doctor')).send({
    patientId, appointmentId: apptId, chiefComplaint: 'Fever', diagnosisText: 'Viral fever', vitals: { temperatureC: 38.5 },
  });
  expect(dx.status).toBe(201);

  // F-09 prescription with allergy warning
  const items = [{
    medicineName: 'Phenoxymethylpenicillin', dose: '1 tab', frequency: '2 times daily', durationDays: 5,
  }];
  const warn = await request(app).post('/api/prescriptions').set(as('doctor')).send({ diagnosisId: dx.body._id, items });
  expect(warn.status).toBe(409);
  const rx = await request(app).post('/api/prescriptions').set(as('doctor')).send({
    diagnosisId: dx.body._id,
    items: [{
      medicineName: 'Paracetamol', dose: '1 tab', frequency: '3 times daily', durationDays: 3,
    }],
  });
  expect(rx.status).toBe(201);

  // F-10 lab request
  const tests = await request(app).get('/api/lab/tests').set(as('doctor'));
  const lab = await request(app).post('/api/lab/requests').set(as('doctor')).send({
    patientId, diagnosisId: dx.body._id, testIds: [tests.body.find((t) => t.testName.startsWith('Complete Blood'))._id], reason: 'Check anaemia',
  });
  expect(lab.status).toBe(201);
  const labId = lab.body[0]._id;

  // F-11 lab workflow
  await request(app).patch(`/api/lab/requests/${labId}/status`).set(as('labtech')).send({ status: 'SAMPLE_COLLECTED' });
  await request(app).patch(`/api/lab/requests/${labId}/status`).set(as('labtech')).send({ status: 'IN_PROGRESS' });
  const result = await request(app).put(`/api/lab/requests/${labId}/result`).set(as('labtech')).send({ resultValue: '10.1' });
  expect(result.body.result.isAbnormal).toBe(true);
  const verified = await request(app).patch(`/api/lab/requests/${labId}/verify`).set(as('labtech'));
  expect(verified.body.status).toBe('COMPLETED');

  // F-12 bill and payments
  const bill = await request(app).post('/api/bills').set(as('billing')).send({ patientId });
  expect(bill.status).toBe(201);
  expect(bill.body.items).toHaveLength(2);
  const half = await request(app).post(`/api/bills/${bill.body._id}/payments`).set(as('billing')).send({ amount: 500, method: 'CASH' });
  expect(half.body.bill.status).toBe('PARTIALLY_PAID');
  const rest = bill.body.total - 500;
  const paid = await request(app).post(`/api/bills/${bill.body._id}/payments`).set(as('billing')).send({ amount: rest, method: 'MOBILE_BANKING' });
  expect(paid.body.bill.status).toBe('PAID');
});
