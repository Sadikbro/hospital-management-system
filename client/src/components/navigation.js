/**
 * Sidebar menu for each role.
 * @module components/navigation
 */

const NAV = Object.freeze({
  admin: [
    { to: '/', label: 'Dashboard' },
    { to: '/admin/doctors', label: 'Doctors' },
    { to: '/patients', label: 'Patients' },
  ],
  receptionist: [
    { to: '/', label: 'Dashboard' },
    { to: '/patients', label: 'Patients' },
    { to: '/doctors', label: 'Doctor Availability' },
    { to: '/appointments', label: 'Appointments' },
  ],
  patient: [
    { to: '/', label: 'Dashboard' },
    { to: '/doctors', label: 'Book Appointment' },
    { to: '/appointments', label: 'My Appointments' },
    { to: '/me/records', label: 'My Records' },
    { to: '/me/bills', label: 'My Bills' },
    { to: '/me/profile', label: 'My Profile' },
  ],
  doctor: [
    { to: '/', label: 'Dashboard' },
    { to: '/schedule', label: 'My Schedule' },
    { to: '/lab-results', label: 'Lab Requests' },
  ],
  labtech: [
    { to: '/', label: 'Dashboard' },
    { to: '/lab', label: 'Lab Work Queue' },
  ],
  billing: [
    { to: '/', label: 'Dashboard' },
    { to: '/billing', label: 'Billing' },
  ],
});

export default NAV;
