/**
 * View doctor availability and book a slot (F-04, F-05).
 * @module pages/appointments/FindDoctorPage
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { appointmentApi, doctorApi } from '../../api';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import SlotPicker from './SlotPicker';
import PatientPicker from './PatientPicker';
import { availabilitySummary } from '../doctors/DoctorsAdminPage';
import {
  formatDate, formatMoney, noonOf, todayISO,
} from '../../utils/format';

/**
 * @returns {JSX.Element} Find doctor and book page.
 */
export default function FindDoctorPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ q: '', specialization: '' });
  const [doctor, setDoctor] = useState(null);
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState('');
  const [patient, setPatient] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const { data: specs } = useLoad(() => doctorApi.specializations(), []);
  const { data: doctors } = useLoad(
    () => doctorApi.list(filters),
    [filters.q, filters.specialization],
  );
  const isReception = user.role === 'receptionist';

  const book = async () => {
    if (isReception && !patient) {
      setError('Choose a patient first');
      return;
    }
    try {
      const appt = await appointmentApi.book({
        doctorId: doctor._id,
        date,
        time: slot,
        reason,
        ...(isReception ? { patientId: patient._id } : {}),
      });
      navigate('/appointments', { state: { notice: `Appointment ${appt.appointmentNo} confirmed for ${formatDate(appt.dateTime)} at ${slot}.` } });
    } catch (err) {
      setError(errorMessage(err));
      setSlot('');
    }
  };

  return (
    <>
      <PageHeader title={isReception ? 'Doctor availability' : 'Book an appointment'} subtitle="Choose a doctor, a date and a free time slot" />
      <div className="split">
        <section className="card">
          <div className="toolbar">
            <input aria-label="Search doctors" placeholder="Doctor name or department" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
            <select aria-label="Specialization" value={filters.specialization} onChange={(e) => setFilters({ ...filters, specialization: e.target.value })}>
              <option value="">All specializations</option>
              {(specs || []).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          {(doctors || []).map((d) => (
            <button key={d._id} type="button" className={`doctor-card ${doctor && doctor._id === d._id ? 'selected' : ''}`} onClick={() => { setDoctor(d); setSlot(''); setError(''); }}>
              <strong>{d.name}</strong>
              <span>{`${d.specialization} · ${d.department}`}</span>
              <span className="muted small">{availabilitySummary(d.availability)}</span>
              <span className="fee">{formatMoney(d.consultationFee)}</span>
            </button>
          ))}
          {doctors && doctors.length === 0 && <p className="muted">No doctors match your search.</p>}
        </section>
        <section className="card">
          {!doctor && <p className="muted">Select a doctor to see free slots.</p>}
          {doctor && (
            <>
              <h3>{doctor.name}</h3>
              <SlotPicker doctorId={doctor._id} date={date} onDateChange={setDate} value={slot} onChange={setSlot} />
              {slot && (
                <div className="book-box">
                  <Alert type="error">{error}</Alert>
                  {isReception && <PatientPicker value={patient} onChange={setPatient} />}
                  <div className="field">
                    <label htmlFor="reason">Reason for visit</label>
                    <input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Fever for 3 days" />
                  </div>
                  <button type="button" className="btn btn-primary" onClick={book}>
                    {`Book ${formatDate(noonOf(date))} at ${slot}`}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
