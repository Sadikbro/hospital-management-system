/**
 * Home page with numbers and shortcuts for the logged-in role.
 * @module pages/DashboardPage
 */
import { Link } from 'react-router-dom';
import { authApi } from '../api';
import { useAuth } from '../context/AuthContext';
import useLoad from '../utils/useLoad';
import PageHeader from '../components/PageHeader';
import Alert from '../components/Alert';
import { formatDate, ROLE_LABELS } from '../utils/format';

const REGISTERED_PATIENTS = 'Registered patients';

const CARDS = {
  admin: [['doctors', 'Active doctors', '/admin/doctors'], ['patients', REGISTERED_PATIENTS, '/patients'], ['todayAppointments', 'Appointments today', null]],
  receptionist: [['todayAppointments', 'Appointments today', '/appointments'], ['patients', REGISTERED_PATIENTS, '/patients'], ['doctors', 'Doctors on staff', '/doctors']],
  doctor: [['todayAppointments', 'My patients today', '/schedule'], ['pendingLabs', 'Lab tests in progress', '/lab-results']],
  patient: [['upcoming', 'Upcoming appointments', '/appointments'], ['doctors', 'Doctors you can book', '/doctors']],
  labtech: [['pendingLabs', 'Tests waiting in queue', '/lab']],
  billing: [['unpaidBills', 'Unpaid or partly paid bills', '/billing'], ['patients', REGISTERED_PATIENTS, '/billing']],
};

/**
 * @returns {JSX.Element} Dashboard.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error } = useLoad(() => authApi.summary(), []);
  const cards = CARDS[user.role] || [];

  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} subtitle={`${ROLE_LABELS[user.role]} dashboard, ${formatDate(new Date())}`} />
      <Alert type="error">{error}</Alert>
      <div className="stats">
        {cards.map(([key, label, to]) => {
          const body = (
            <>
              <span className="stat-value">{data ? data[key] : '-'}</span>
              <span className="stat-label">{label}</span>
            </>
          );
          return to
            ? <Link key={key} to={to} className="stat-card">{body}</Link>
            : <div key={key} className="stat-card">{body}</div>;
        })}
      </div>
      {user.doctor && (
        <div className="card">
          <h3>My profile</h3>
          <p>
            {user.doctor.specialization}
            {' · '}
            {user.doctor.department}
            {' · '}
            {user.doctor.qualification}
          </p>
        </div>
      )}
    </>
  );
}
