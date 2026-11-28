/**
 * Tests for time helpers.
 */
const time = require('../src/utils/time');

test('toMinutes and toHHMM are inverse', () => {
  expect(time.toMinutes('09:30')).toBe(570);
  expect(time.toHHMM(570)).toBe('09:30');
  expect(time.toHHMM(0)).toBe('00:00');
});

test('dayOfWeek', () => {
  expect(time.dayOfWeek('2026-11-28')).toBe(6); // Saturday
});

test('localDateTime uses Dhaka time', () => {
  expect(time.localDateTime('2026-12-01', '09:00').toISOString()).toBe('2026-12-01T03:00:00.000Z');
});

test('addDays crosses month and year ends', () => {
  expect(time.addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(time.addDays('2026-03-01', -1)).toBe('2026-02-28');
});

test('hoursBetween', () => {
  expect(time.hoursBetween(new Date('2026-01-01T00:00:00Z'), new Date('2026-01-01T01:30:00Z'))).toBe(1.5);
});
