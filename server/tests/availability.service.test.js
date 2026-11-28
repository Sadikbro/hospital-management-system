/**
 * Tests for free slot calculation (F-04).
 */
const { calculateFreeSlots } = require('../src/services/availability.service');
const { localDateTime } = require('../src/utils/time');

// 2026-12-01 is a Tuesday (dayOfWeek 2).
const DATE = '2026-12-01';
const PAST = new Date('2026-01-01T00:00:00Z');
const morning = [{
  dayOfWeek: 2, startTime: '09:00', endTime: '10:00', slotMinutes: 15,
}];

describe('calculateFreeSlots', () => {
  test('returns every slot when nothing is booked', () => {
    expect(calculateFreeSlots(morning, [], DATE, PAST)).toEqual(['09:00', '09:15', '09:30', '09:45']);
  });

  test('removes booked slots', () => {
    const booked = [localDateTime(DATE, '09:15')];
    expect(calculateFreeSlots(morning, booked, DATE, PAST)).toEqual(['09:00', '09:30', '09:45']);
  });

  test('returns nothing on a day the doctor does not work', () => {
    expect(calculateFreeSlots(morning, [], '2026-12-02', PAST)).toEqual([]);
  });

  // Boundary: the last slot must end by endTime
  test('does not create a slot that runs past the end time', () => {
    const rows = [{
      dayOfWeek: 2, startTime: '09:00', endTime: '09:40', slotMinutes: 15,
    }];
    expect(calculateFreeSlots(rows, [], DATE, PAST)).toEqual(['09:00', '09:15']);
  });

  // Boundary: a slot that starts exactly now is not offered
  test('hides slots that start now or earlier', () => {
    const now = localDateTime(DATE, '09:30');
    expect(calculateFreeSlots(morning, [], DATE, now)).toEqual(['09:45']);
  });

  test('returns nothing when the day is fully booked', () => {
    const booked = ['09:00', '09:15', '09:30', '09:45'].map((t) => localDateTime(DATE, t));
    expect(calculateFreeSlots(morning, booked, DATE, PAST)).toEqual([]);
  });

  test('merges two periods on the same day in time order', () => {
    const rows = [
      {
        dayOfWeek: 2, startTime: '15:00', endTime: '15:30', slotMinutes: 30,
      },
      {
        dayOfWeek: 2, startTime: '09:00', endTime: '09:30', slotMinutes: 30,
      },
    ];
    expect(calculateFreeSlots(rows, [], DATE, PAST)).toEqual(['09:00', '15:00']);
  });
});
