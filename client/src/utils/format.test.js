/**
 * Tests for formatting helpers.
 */
import {
  ageFrom, formatMoney, statusLabel, todayISO, formatTime,
} from './format';

test('age just before and on the birthday', () => {
  expect(ageFrom('2000-06-15', new Date(2026, 5, 14))).toBe(25);
  expect(ageFrom('2000-06-15', new Date(2026, 5, 15))).toBe(26);
});

test('money format', () => {
  expect(formatMoney(1250)).toBe('Tk 1,250.00');
  expect(formatMoney(undefined)).toBe('Tk 0.00');
});

test('status label', () => {
  expect(statusLabel('PARTIALLY_PAID')).toBe('Partially paid');
  expect(statusLabel('')).toBe('');
});

test('today in Dhaka rolls over at 18:00 UTC', () => {
  expect(todayISO(new Date('2026-11-28T17:59:00Z'))).toBe('2026-11-28');
  expect(todayISO(new Date('2026-11-28T18:00:00Z'))).toBe('2026-11-29');
});

test('time shown in Dhaka time', () => {
  expect(formatTime('2026-12-01T03:00:00Z')).toBe('09:00');
});
