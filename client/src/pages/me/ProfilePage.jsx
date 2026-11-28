/**
 * Patient edits their own contact details (F-02 A2).
 * @module pages/me/ProfilePage
 */
import { useEffect, useState } from 'react';
import { patientApi } from '../../api';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import PatientFields, { fromPatient, toPatientBody, validatePatient } from '../patients/PatientFields';

/**
 * @returns {JSX.Element} Profile page.
 */
export default function ProfilePage() {
  const { user } = useAuth();
  const [form, setForm] = useState(null);
  const [patientNo, setPatientNo] = useState('');
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState({});

  useEffect(() => {
    patientApi.get(user.patientId).then((p) => {
      setForm(fromPatient(p));
      setPatientNo(p.patientNo);
    }).catch((err) => setNotice({ type: 'error', text: errorMessage(err) }));
  }, [user.patientId]);

  const save = async (e) => {
    e.preventDefault();
    const found = validatePatient(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    const {
      phone, email, address, emergencyContact,
    } = toPatientBody(form);
    try {
      await patientApi.update(user.patientId, {
        phone, email, address, emergencyContact,
      });
      setNotice({ type: 'success', text: 'Contact details updated.' });
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title="My profile" subtitle={`Patient ID ${patientNo}. Ask reception to change your name, birth date or allergies.`} />
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      {form && (
        <form className="card" onSubmit={save} noValidate>
          <PatientFields form={form} errors={errors} onChange={(e) => setForm({ ...form, [e.target.name]: e.target.value })} contactOnly />
          <div className="row-end">
            <button type="submit" className="btn btn-primary">Save contact details</button>
          </div>
        </form>
      )}
    </>
  );
}
