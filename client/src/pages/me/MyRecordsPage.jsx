/**
 * Patient's own prescriptions and released lab results.
 * @module pages/me/MyRecordsPage
 */
import { patientApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import PatientHistory from '../clinical/PatientHistory';

/**
 * @returns {JSX.Element} My records page.
 */
export default function MyRecordsPage() {
  const { user } = useAuth();
  const { data, error } = useLoad(() => patientApi.history(user.patientId), [user.patientId]);
  return (
    <>
      <PageHeader title="My medical records" subtitle="Diagnoses, prescriptions and verified lab results" />
      <Alert type="error">{error}</Alert>
      {data && <PatientHistory history={data} />}
    </>
  );
}
