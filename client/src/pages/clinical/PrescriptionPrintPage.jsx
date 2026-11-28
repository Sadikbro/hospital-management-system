/**
 * Printable prescription (UC-09 step 4-5). Use the browser's Print / Save as PDF.
 * @module pages/clinical/PrescriptionPrintPage
 */
import { useParams } from 'react-router-dom';
import { prescriptionApi } from '../../api';
import useLoad from '../../utils/useLoad';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { ageFrom, formatDate } from '../../utils/format';

/**
 * @returns {JSX.Element} Prescription sheet.
 */
export default function PrescriptionPrintPage() {
  const { id } = useParams();
  const { data: rx, error } = useLoad(() => prescriptionApi.get(id), [id]);
  if (error) {
    return <Alert type="error">{error}</Alert>;
  }
  if (!rx) {
    return <p className="muted">Loading...</p>;
  }
  const p = rx.patientId;
  const d = rx.doctorId;
  return (
    <div className="paper">
      <div className="paper-head">
        <div>
          <h2>CarePoint Hospital</h2>
          <p className="muted small">Plot 16, Aftab Uddin Ahmed Road, Bashundhara R/A, Dhaka</p>
        </div>
        <div className="right">
          <strong>{d.name}</strong>
          <div className="small">{d.qualification}</div>
          <div className="small">{`${d.specialization} · ${d.registrationNo}`}</div>
        </div>
      </div>
      <div className="paper-meta">
        <span>{`Patient: ${p.name} (${p.patientNo})`}</span>
        <span>{`Age: ${ageFrom(p.dateOfBirth)} · ${p.gender}`}</span>
        <span>{`Date: ${formatDate(rx.createdAt)}`}</span>
        <StatusBadge status={rx.status} />
      </div>
      {rx.diagnosisId && <p>{`Diagnosis: ${rx.diagnosisId.diagnosisText}`}</p>}
      <h1 className="rx">Rx</h1>
      <ol className="rx-list">
        {rx.items.map((i) => (
          <li key={`${i.medicineName}-${i.dose}-${i.frequency}`}>
            <strong>{`${i.medicineName} ${i.strength}`}</strong>
            {` ${i.form}`}
            <div>{`${i.dose}, ${i.frequency}, for ${i.durationDays} days. ${i.instructions}`}</div>
          </li>
        ))}
      </ol>
      {rx.advice && <p>{`Advice: ${rx.advice}`}</p>}
      {rx.status === 'CANCELLED' && <p className="tag-danger">{`Cancelled: ${rx.cancelReason}`}</p>}
      <div className="row-end no-print">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>
    </div>
  );
}
