/**
 * Tests for doctor availability rules (F-03).
 */
const { validateAvailability } = require('../src/services/doctor.service');
const { ValidationError } = require('../src/utils/errors');

const row = (startTime, endTime, dayOfWeek = 1, slotMinutes = 15) => ({
  dayOfWeek, startTime, endTime, slotMinutes,
});

describe('validateAvailability', () => {
  test('accepts normal working hours', () => {
    expect(() => validateAvailability([row('09:00', '13:00'), row('15:00', '18:00')])).not.toThrow();
  });

  test('accepts a period exactly one slot long', () => {
    expect(() => validateAvailability([row('09:00', '09:15')])).not.toThrow();
  });

  test('rejects end before start', () => {
    expect(() => validateAvailability([row('13:00', '09:00')])).toThrow(ValidationError);
  });

  test('rejects a period shorter than one slot', () => {
    expect(() => validateAvailability([row('09:00', '09:10')])).toThrow(ValidationError);
  });

  test('rejects overlapping periods on the same day', () => {
    expect(() => validateAvailability([row('09:00', '12:00'), row('11:00', '14:00')])).toThrow(ValidationError);
  });

  test('allows the same hours on different days', () => {
    expect(() => validateAvailability([row('09:00', '12:00', 1), row('09:00', '12:00', 2)])).not.toThrow();
  });
});
