/**
 * Patient's earlier visits, prescriptions and lab results (UC-08 step 2).
 * @module pages/clinical/PatientHistory
 */
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

/**
 * @param {{history: object}} props - Result of GET /patients/:id/history.
 * @returns {JSX.Element} History panel.
 */
export default function PatientHistory({ history }) {
  const { diagnoses, prescriptions, labRequests } = history;
  return (
    <div className="card">
      <h3>Medical history</h3>
      <h4>Diagnoses</h4>
      {diagnoses.length === 0 && <p className="muted small">No earlier diagnoses.</p>}
      <ul className="timeline">
        {diagnoses.map((d) => (
          <li key={d._id}>
            <strong>{d.diagnosisText}</strong>
            {d.icd10Code && <span className="mono small">{` ${d.icd10Code}`}</span>}
            <div className="muted small">{`${formatDate(d.createdAt)} · ${d.doctorId ? d.doctorId.name : ''}`}</div>
          </li>
        ))}
      </ul>
      <h4>Prescriptions</h4>
      {prescriptions.length === 0 && <p className="muted small">None.</p>}
      <ul className="timeline">
        {prescriptions.map((p) => (
          <li key={p._id}>
            <Link to={`/prescriptions/${p._id}`}>{p.items.map((i) => i.medicineName).join(', ')}</Link>
            {' '}
            <StatusBadge status={p.status} />
            <div className="muted small">{formatDate(p.createdAt)}</div>
          </li>
        ))}
      </ul>
      <h4>Lab tests</h4>
      {labRequests.length === 0 && <p className="muted small">None.</p>}
      <ul className="timeline">
        {labRequests.map((l) => (
          <li key={l._id}>
            <span>{l.testId.testName}</span>
            {' '}
            <StatusBadge status={l.status} />
            {l.result && (
              <div className={l.result.isAbnormal ? 'tag-danger' : 'small'}>
                {`Result: ${l.result.resultValue} ${l.result.unit}${l.result.isAbnormal ? ' (outside range)' : ''}`}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
