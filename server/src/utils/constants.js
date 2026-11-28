/**
 * Shared constants and status enums (Coding Standard Rule 5: no magic strings).
 * @module utils/constants
 */

/** User roles. */
const ROLES = Object.freeze({
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  PATIENT: 'patient',
  LAB_TECH: 'labtech',
  BILLING: 'billing',
});

/** Appointment states (SRS Appendix A). */
const APPOINTMENT_STATUS = Object.freeze({
  REQUESTED: 'REQUESTED',
  CONFIRMED: 'CONFIRMED',
  CHECKED_IN: 'CHECKED_IN',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
});

/** Statuses that keep a slot occupied. */
const ACTIVE_APPOINTMENT_STATUSES = Object.freeze([
  APPOINTMENT_STATUS.REQUESTED,
  APPOINTMENT_STATUS.CONFIRMED,
  APPOINTMENT_STATUS.CHECKED_IN,
  APPOINTMENT_STATUS.COMPLETED,
]);

/** Prescription states. */
const PRESCRIPTION_STATUS = Object.freeze({ ACTIVE: 'ACTIVE', CANCELLED: 'CANCELLED' });

/** Laboratory test request states. */
const LAB_STATUS = Object.freeze({
  REQUESTED: 'REQUESTED',
  SAMPLE_COLLECTED: 'SAMPLE_COLLECTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
});

/** Lab request urgency. */
const URGENCY = Object.freeze({ ROUTINE: 'ROUTINE', URGENT: 'URGENT' });

/** Bill states. */
const BILL_STATUS = Object.freeze({
  GENERATED: 'GENERATED',
  UNPAID: 'UNPAID',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
});

/** Accepted payment methods. */
const PAYMENT_METHODS = Object.freeze(['CASH', 'CARD', 'MOBILE_BANKING']);

/** Failed logins allowed before the account is locked (FR-01). */
const MAX_FAILED_LOGINS = 5;
/** Lock duration after too many failed logins, in minutes. */
const LOCK_MINUTES = 15;
/** A diagnosis can be edited directly only within this many hours (FR-08.9). */
const MAX_EDIT_HOURS = 24;
/** A reschedule must happen at least this many hours before the old time. */
const MIN_RESCHEDULE_HOURS = 2;
/** Time zone offset of the hospital (Dhaka). */
const HOSPITAL_TZ_OFFSET = '+06:00';
/** How many days ahead to look for the next free date. */
const NEXT_DATE_SEARCH_DAYS = 14;

module.exports = {
  ROLES,
  APPOINTMENT_STATUS,
  ACTIVE_APPOINTMENT_STATUSES,
  PRESCRIPTION_STATUS,
  LAB_STATUS,
  URGENCY,
  BILL_STATUS,
  PAYMENT_METHODS,
  MAX_FAILED_LOGINS,
  LOCK_MINUTES,
  MAX_EDIT_HOURS,
  MIN_RESCHEDULE_HOURS,
  HOSPITAL_TZ_OFFSET,
  NEXT_DATE_SEARCH_DAYS,
};
