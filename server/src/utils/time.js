/**
 * Date and time helpers. All slot times are in hospital local time (Dhaka, UTC+6).
 * @module utils/time
 */
const { HOSPITAL_TZ_OFFSET } = require('./constants');

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Converts "HH:mm" to minutes after midnight.
 * @param {string} hhmm - Time such as "09:30".
 * @returns {number} Minutes after midnight.
 */
function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Converts minutes after midnight to "HH:mm".
 * @param {number} minutes - Minutes after midnight.
 * @returns {string} Time such as "09:30".
 */
function toHHMM(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Returns the weekday (0 = Sunday) of a calendar date string.
 * @param {string} date - Date as "YYYY-MM-DD".
 * @returns {number} Day of week, 0 to 6.
 */
function dayOfWeek(date) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/**
 * Builds a Date for a hospital-local date and time.
 * @param {string} date - "YYYY-MM-DD".
 * @param {string} time - "HH:mm".
 * @returns {Date} The instant in time.
 */
function localDateTime(date, time) {
  return new Date(`${date}T${time}:00${HOSPITAL_TZ_OFFSET}`);
}

/**
 * Returns the start and end instants of a hospital-local calendar day.
 * @param {string} date - "YYYY-MM-DD".
 * @returns {{start: Date, end: Date}} Range covering the day.
 */
function dayRange(date) {
  const start = localDateTime(date, '00:00');
  return { start, end: new Date(start.getTime() + MS_PER_DAY) };
}

/**
 * Adds days to a "YYYY-MM-DD" date string.
 * @param {string} date - Start date.
 * @param {number} days - Days to add.
 * @returns {string} New date as "YYYY-MM-DD".
 */
function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Hours between two instants.
 * @param {Date} from - Earlier instant.
 * @param {Date} [to=new Date()] - Later instant.
 * @returns {number} Elapsed hours (can be fractional).
 */
function hoursBetween(from, to = new Date()) {
  return (new Date(to).getTime() - new Date(from).getTime()) / MS_PER_HOUR;
}

module.exports = {
  toMinutes, toHHMM, dayOfWeek, localDateTime, dayRange, addDays, hoursBetween, MS_PER_MINUTE,
};
