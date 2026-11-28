/**
 * Route table. Each route is limited to the roles that may use it.
 * @module App
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/patients/PatientsPage';
import DoctorsAdminPage from './pages/doctors/DoctorsAdminPage';
import FindDoctorPage from './pages/appointments/FindDoctorPage';
import AppointmentsPage from './pages/appointments/AppointmentsPage';
import SchedulePage from './pages/clinical/SchedulePage';
import ConsultationPage from './pages/clinical/ConsultationPage';
import PrescriptionPrintPage from './pages/clinical/PrescriptionPrintPage';
import DoctorLabPage from './pages/lab/DoctorLabPage';
import LabQueuePage from './pages/lab/LabQueuePage';
import BillingPage from './pages/billing/BillingPage';
import ReceiptPage from './pages/billing/ReceiptPage';
import MyRecordsPage from './pages/me/MyRecordsPage';
import MyBillsPage from './pages/me/MyBillsPage';
import ProfilePage from './pages/me/ProfilePage';

/**
 * Wraps a page in a role check.
 * @param {string[]} roles - Allowed roles.
 * @param {JSX.Element} page - Page.
 * @returns {JSX.Element} Guarded page.
 */
const only = (roles, page) => <ProtectedRoute roles={roles}>{page}</ProtectedRoute>;

/**
 * @returns {JSX.Element} The application routes.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="patients" element={only(['receptionist', 'admin'], <PatientsPage />)} />
        <Route path="admin/doctors" element={only(['admin'], <DoctorsAdminPage />)} />
        <Route path="doctors" element={only(['receptionist', 'patient'], <FindDoctorPage />)} />
        <Route path="appointments" element={only(['receptionist', 'patient'], <AppointmentsPage />)} />
        <Route path="schedule" element={only(['doctor'], <SchedulePage />)} />
        <Route path="consult/:appointmentId" element={only(['doctor'], <ConsultationPage />)} />
        <Route path="prescriptions/:id" element={only(['doctor', 'patient'], <PrescriptionPrintPage />)} />
        <Route path="lab-results" element={only(['doctor'], <DoctorLabPage />)} />
        <Route path="lab" element={only(['labtech'], <LabQueuePage />)} />
        <Route path="billing" element={only(['billing'], <BillingPage />)} />
        <Route path="bills/:id" element={only(['billing', 'patient'], <ReceiptPage />)} />
        <Route path="me/records" element={only(['patient'], <MyRecordsPage />)} />
        <Route path="me/bills" element={only(['patient'], <MyBillsPage />)} />
        <Route path="me/profile" element={only(['patient'], <ProfilePage />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
