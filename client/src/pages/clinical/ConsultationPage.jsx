/**
 * Consultation screen: history on the left, diagnosis then prescription and
 * lab request forms on the right (F-08, F-09, F-10).
 * @module pages/clinical/ConsultationPage
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { appointmentApi, diagnosisApi, patientApi } from '../../api';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import DiagnosisForm from './DiagnosisForm';
import PrescriptionForm from './PrescriptionForm';
import LabRequestForm from './LabRequestForm';
import PatientHistory from './PatientHistory';
import { ageFrom, formatDate, formatTime } from '../../utils/format';

/** Display names and units for vital signs. */
const VITAL_LABELS = {
  temperatureC: ['Temp', ' °C'],
  bloodPressure: ['BP', ' mmHg'],
  pulseBpm: ['Pulse', ' bpm'],
  weightKg: ['Weight', ' kg'],
  heightCm: ['Height', ' cm'],
};

/**
 * Loads the appointment, its diagnosis (if any) and the patient's history.
 * @param {string} appointmentId - Appointment ID.
 * @returns {Promise<object>} Visit data.
 */
async function loadVisit(appointmentId) {
  const list = await appointmentApi.schedule({});
  const appointment = list.find((a) => a._id === appointmentId);
  if (!appointment) {
    throw new Error('Appointment not found');
  }
  const [diagnosis, history] = await Promise.all([
    diagnosisApi.byAppointment(appointmentId),
    patientApi.history(appointment.patientId._id),
  ]);
  return { appointment, diagnosis, history };
}

/**
 * @returns {JSX.Element} Consultation page.
 */
export default function ConsultationPage() {
  const { appointmentId } = useParams();
  const [notice, setNotice] = useState('');
  const { data, error, reload } = useLoad(() => loadVisit(appointmentId), [appointmentId]);

  if (error) {
    return <Alert type="error">{error}</Alert>;
  }
  if (!data) {
    return <p className="muted">Loading...</p>;
  }
  const { appointment, diagnosis, history } = data;
  const p = appointment.patientId;

  const done = (text) => { setNotice(text); reload(); };

  return (
    <>
      <PageHeader title={`Consultation: ${p.name}`} subtitle={`${p.patientNo} · ${ageFrom(p.dateOfBirth)} y · ${p.gender} · ${formatDate(appointment.dateTime)} ${formatTime(appointment.dateTime)}`}>
        <StatusBadge status={appointment.status} />
        <Link to="/schedule" className="btn btn-ghost">Back to schedule</Link>
      </PageHeader>
      <Alert type="success" onClose={() => setNotice('')}>{notice}</Alert>
      {p.allergies.length > 0 && <div className="alert alert-warn"><span>{`Allergies: ${p.allergies.join(', ')}`}</span></div>}
      <div className="split split-wide">
        <PatientHistory history={history} />
        <div className="stack">
          <div className="card">
            <strong>Reason for visit: </strong>
            {appointment.reason || '-'}
          </div>
          {!diagnosis && appointment.status === 'CHECKED_IN' && (
            <DiagnosisForm appointment={appointment} onSaved={() => done('Diagnosis saved. The visit is now completed.')} />
          )}
          {diagnosis && (
            <>
              <div className="card">
                <h3>Diagnosis</h3>
                <p>
                  <strong>{diagnosis.diagnosisText}</strong>
                  {diagnosis.icd10Code && ` (${diagnosis.icd10Code})`}
                </p>
                <p className="small">{`Complaint: ${diagnosis.chiefComplaint}`}</p>
                <p className="small muted">
                  {Object.entries(VITAL_LABELS)
                    .filter(([k]) => diagnosis.vitals && diagnosis.vitals[k])
                    .map(([k, [label, unit]]) => `${label} ${diagnosis.vitals[k]}${unit}`)
                    .join(' · ')}
                </p>
              </div>
              <PrescriptionForm diagnosisId={diagnosis._id} allergies={p.allergies} onSaved={() => done('Prescription saved. It is listed under Prescriptions in the history.')} />
              <LabRequestForm patientId={p._id} diagnosisId={diagnosis._id} onSaved={(r) => done(`${r.length} lab test(s) sent to the lab queue.`)} />
            </>
          )}
        </div>
      </div>
    </>
  );
}
