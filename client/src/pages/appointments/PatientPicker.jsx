/**
 * Search box that lets reception pick a patient.
 * @module pages/appointments/PatientPicker
 */
import { useState } from 'react';
import { patientApi } from '../../api';

/**
 * @param {{value: object, onChange: Function}} props - Selected patient.
 * @returns {JSX.Element} Picker.
 */
export default function PatientPicker({ value, onChange }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const search = async () => {
    setResults(await patientApi.search(query));
  };

  if (value) {
    return (
      <div className="picked">
        <span>
          <strong>{value.name}</strong>
          {` (${value.patientNo}, ${value.phone})`}
        </span>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => onChange(null)}>Change</button>
      </div>
    );
  }
  return (
    <div>
      <div className="toolbar">
        <input aria-label="Find patient" placeholder="Patient name, phone or ID" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }} />
        <button type="button" className="btn" onClick={search}>Find</button>
      </div>
      {results.map((p) => (
        <button key={p._id} type="button" className="list-option" onClick={() => onChange(p)}>
          {`${p.name} · ${p.patientNo} · ${p.phone}`}
        </button>
      ))}
    </div>
  );
}
