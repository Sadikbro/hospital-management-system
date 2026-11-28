/**
 * Prescription form with an allergy check (F-09, UC-09).
 * @module pages/clinical/PrescriptionForm
 */
import { useState } from 'react';
import { prescriptionApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import Alert from '../../components/Alert';

const EMPTY_LINE = {
  medicineName: '', strength: '', form: '', dose: '1 tablet', frequency: '3 times daily', durationDays: 5, instructions: 'After meals',
};

let lineCounter = 0;

/**
 * Makes an empty medicine line with its own ID, so React keeps the right
 * inputs together when a line in the middle is removed.
 * @returns {object} A new line.
 */
function newLine() {
  lineCounter += 1;
  return { ...EMPTY_LINE, lineId: lineCounter };
}

/**
 * Checks each medicine line.
 * @param {object[]} items - Lines.
 * @returns {string} First problem, or empty string.
 */
export function validateItems(items) {
  if (items.length === 0) {
    return 'Add at least one medicine';
  }
  const bad = items.findIndex((i) => !i.medicineName.trim() || !i.dose.trim() || !i.frequency.trim()
    || !(Number(i.durationDays) >= 1 && Number(i.durationDays) <= 365));
  return bad >= 0 ? `Line ${bad + 1}: medicine, dose, frequency and a duration of 1 to 365 days are required` : '';
}

/**
 * @param {{diagnosisId: string, allergies: string[], onSaved: Function}} props
 *   - Diagnosis to prescribe for and the patient's allergies.
 * @returns {JSX.Element} Form.
 */
export default function PrescriptionForm({ diagnosisId, allergies = [], onSaved }) {
  const [items, setItems] = useState(() => [newLine()]);
  const [advice, setAdvice] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [override, setOverride] = useState('');
  const { data: medicines } = useLoad(() => prescriptionApi.medicines(''), []);

  const setLine = (i, key, value) => {
    const next = items.map((line, idx) => (idx === i ? { ...line, [key]: value } : line));
    if (key === 'medicineName' && medicines) {
      const med = medicines.find((m) => m.genericName === value);
      if (med) {
        next[i] = { ...next[i], strength: med.strength, form: med.form };
      }
    }
    setItems(next);
    setWarning('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validateItems(items);
    setError(problem);
    if (problem) {
      return;
    }
    try {
      const res = await prescriptionApi.create({
        diagnosisId,
        items: items.map(({ lineId, ...line }) => ({
          ...line, durationDays: Number(line.durationDays),
        })),
        advice,
        allergyOverrideReason: override.trim(),
      });
      onSaved(res.prescription);
    } catch (err) {
      if (err.response && err.response.status === 409) {
        setWarning(errorMessage(err));
      } else {
        setError(errorMessage(err));
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      <h3>Create prescription</h3>
      {allergies.length > 0 && <p className="tag-danger">{`Known allergies: ${allergies.join(', ')}`}</p>}
      <Alert type="error">{error}</Alert>
      {warning && (
        <div className="alert alert-warn">
          <div>
            <strong>{warning}</strong>
            <p>Remove the medicine, or enter a reason to prescribe it anyway. The reason is logged.</p>
            <input aria-label="Override reason" placeholder="Reason for override" value={override} onChange={(e) => setOverride(e.target.value)} />
          </div>
        </div>
      )}
      <datalist id="medicine-list">
        {(medicines || []).map((m) => <option key={m._id} value={m.genericName}>{`${m.brandName} ${m.strength}`}</option>)}
      </datalist>
      <table className="table compact rx-table">
        <thead>
          <tr>
            <th>Medicine</th>
            <th>Strength</th>
            <th>Dose</th>
            <th>Frequency</th>
            <th>Days</th>
            <th>Instructions</th>
            <th aria-label="Remove" />
          </tr>
        </thead>
        <tbody>
          {items.map((line, i) => (
            <tr key={line.lineId}>
              <td><input aria-label={`Medicine ${i + 1}`} list="medicine-list" value={line.medicineName} onChange={(e) => setLine(i, 'medicineName', e.target.value)} /></td>
              <td><input aria-label="Strength" value={line.strength} onChange={(e) => setLine(i, 'strength', e.target.value)} /></td>
              <td><input aria-label="Dose" value={line.dose} onChange={(e) => setLine(i, 'dose', e.target.value)} /></td>
              <td><input aria-label="Frequency" value={line.frequency} onChange={(e) => setLine(i, 'frequency', e.target.value)} /></td>
              <td><input aria-label="Days" type="number" min="1" max="365" value={line.durationDays} onChange={(e) => setLine(i, 'durationDays', e.target.value)} /></td>
              <td><input aria-label="Instructions" value={line.instructions} onChange={(e) => setLine(i, 'instructions', e.target.value)} /></td>
              <td><button type="button" className="btn-icon" aria-label="Remove line" onClick={() => setItems(items.filter((_, idx) => idx !== i))}>x</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="btn btn-small" onClick={() => setItems([...items, newLine()])}>+ Add medicine</button>
      <div className="field">
        <label htmlFor="advice">Advice</label>
        <input id="advice" value={advice} onChange={(e) => setAdvice(e.target.value)} placeholder="e.g. Drink plenty of water" />
      </div>
      <div className="row-end">
        <button type="submit" className="btn btn-primary">Save prescription</button>
      </div>
    </form>
  );
}
