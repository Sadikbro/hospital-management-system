/**
 * Request laboratory tests for the patient (F-10, UC-10).
 * @module pages/clinical/LabRequestForm
 */
import { useState } from 'react';
import { labApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import Alert from '../../components/Alert';
import { formatMoney } from '../../utils/format';

/**
 * @param {{patientId: string, diagnosisId: string, onSaved: Function}} props - Patient and visit.
 * @returns {JSX.Element} Form.
 */
export default function LabRequestForm({ patientId, diagnosisId, onSaved }) {
  const { data: tests } = useLoad(() => labApi.tests(), []);
  const [selected, setSelected] = useState([]);
  const [reason, setReason] = useState('');
  const [urgency, setUrgency] = useState('ROUTINE');
  const [error, setError] = useState('');

  const toggle = (id) => setSelected(selected.includes(id)
    ? selected.filter((s) => s !== id) : [...selected, id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selected.length === 0 || reason.trim().length < 3) {
      setError('Choose at least one test and enter the clinical reason');
      return;
    }
    try {
      const saved = await labApi.request({
        patientId, diagnosisId, testIds: selected, reason: reason.trim(), urgency,
      });
      setSelected([]);
      setReason('');
      setError('');
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      <h3>Request lab tests</h3>
      <Alert type="error">{error}</Alert>
      <div className="checks">
        {(tests || []).map((t) => (
          <label key={t._id} className={`check ${selected.includes(t._id) ? 'on' : ''}`}>
            <input type="checkbox" checked={selected.includes(t._id)} onChange={() => toggle(t._id)} />
            <span>{t.testName}</span>
            <small className="muted">{`${t.sampleType} · ${formatMoney(t.price)}`}</small>
          </label>
        ))}
      </div>
      <div className="grid-2-1">
        <div className="field">
          <label htmlFor="lab-reason">Clinical reason *</label>
          <input id="lab-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="urgency">Urgency</label>
          <select id="urgency" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            <option value="ROUTINE">Routine</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
      </div>
      <div className="row-end">
        <button type="submit" className="btn btn-primary">Send to lab</button>
      </div>
    </form>
  );
}
