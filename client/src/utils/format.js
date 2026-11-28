/**
 * Formatting helpers. Times are always shown in hospital time (Asia/Dhaka).
 * @module utils/format
 */

export const TIME_ZONE = 'Asia/Dhaka';

/** Role names shown in the UI. */
export const ROLE_LABELS = Object.freeze({
  admin: 'Administrator',
  doctor: 'Doctor',
  receptionist: 'Receptionist',
  patient: 'Patient',
  labtech: 'Lab Technician',
  billing: 'Billing Officer',
});

/**
 * Today's date in Dhaka as YYYY-MM-DD.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {string} Date.
 */
export function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

/**
 * Turns a YYYY-MM-DD date into midday of that day, so formatting it never
 * slips to the previous or next day because of the time zone.
 * @param {string} isoDate - Date as YYYY-MM-DD.
 * @returns {string} The same date at 12:00.
 */
export function noonOf(isoDate) {
  return `${isoDate}T12:00:00`;
}

/**
 * Formats an instant as a date, for example "28 Nov 2026".
 * @param {string|Date} value - Date.
 * @returns {string} Formatted date, or a dash.
 */
export function formatDate(value) {
  if (!value) {
    return '-';
  }
  return new Date(value).toLocaleDateString('en-GB', {
    timeZone: TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric',
  });
}

/**
 * Formats the time part, for example "09:30".
 * @param {string|Date} value - Date.
 * @returns {string} Time.
 */
export function formatTime(value) {
  return new Date(value).toLocaleTimeString('en-GB', {
    timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit',
  });
}

/**
 * Formats taka amounts, for example "Tk 1,250.00".
 * @param {number} amount - Amount.
 * @returns {string} Money string.
 */
export function formatMoney(amount) {
  return `Tk ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Age in years from a birth date.
 * @param {string|Date} dob - Date of birth.
 * @param {Date} [now=new Date()] - Current time.
 * @returns {number} Whole years.
 */
export function ageFrom(dob, now = new Date()) {
  const birth = new Date(dob);
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday = now.getMonth() < birth.getMonth()
    || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) {
    age -= 1;
  }
  return age;
}

/**
 * Turns "PARTIALLY_PAID" into "Partially paid".
 * @param {string} status - Status constant.
 * @returns {string} Readable label.
 */
export function statusLabel(status) {
  if (!status) {
    return '';
  }
  const text = status.toLowerCase().replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Weekday names, index 0 = Sunday. */
export const DAY_NAMES = Object.freeze(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
