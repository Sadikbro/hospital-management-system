/**
 * Register or edit a patient in a dialog (UC-02 main flow, A1 duplicate, A2 update).
 * @module pages/patients/PatientFormModal
 */
import { useState } from 'react';
import { patientApi } from '../../api';
import { errorMessage } from '../../api/client';
import Modal from '../../components/Modal';
import Alert from '../../components/Alert';
import PatientFields, {
  EMPTY_PATIENT, fromPatient, toPatientBody, validatePatient,
} from './PatientFields';

/**
 * @param {{patient: object, onClose: Function, onSaved: Function}} props
 *   - Patient to edit (omit to register a new one).
 * @returns {JSX.Element} Dialog.
 */
export default function PatientFormModal({ patient, onClose, onSaved }) {
  const [form, setForm] = useState(patient ? fromPatient(patient) : EMPTY_PATIENT);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [duplicate, setDuplicate] = useState(null);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  const save = async (force = false) => {
    const found = validatePatient(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    try {
      const body = toPatientBody(form);
      const saved = patient
        ? await patientApi.update(patient._id, body)
        : await patientApi.create({ ...body, force });
      onSaved(saved, !patient);
    } catch (err) {
      const dup = err.response && err.response.data.details && err.response.data.details.duplicate;
      setDuplicate(dup || null);
      setError(errorMessage(err));
    }
  };

  return (
    <Modal title={patient ? `Edit ${patient.name}` : 'Register patient'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save(false); }} noValidate>
        <Alert type="error">{error}</Alert>
        {duplicate && (
          <div className="alert alert-warn">
            <span>
              Possible duplicate:
              {' '}
              <strong>{duplicate.name}</strong>
              {' '}
              (
              {duplicate.patientNo}
              ). Open that record instead, or save anyway if this is a different person.
            </span>
            <button type="button" className="btn btn-ghost" onClick={() => save(true)}>Save anyway</button>
          </div>
        )}
        <PatientFields form={form} errors={errors} onChange={change} />
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{patient ? 'Save changes' : 'Register'}</button>
        </div>
      </form>
    </Modal>
  );
}
