/**
 * List, reschedule and cancel appointments (F-05 A2, F-06).
 * @module pages/appointments/AppointmentsPage
 */
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { appointmentApi, doctorApi } from '../../api';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import SlotPicker from './SlotPicker';
import {
  formatDate, formatTime, noonOf, todayISO,
} from '../../utils/format';

const STATUSES = ['', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
const OPEN = ['REQUESTED', 'CONFIRMED'];

/**
 * @returns {JSX.Element} Appointments page.
 */
export default function AppointmentsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const isReception = user.role === 'receptionist';
  const [filters, setFilters] = useState({ date: isReception ? todayISO() : '', doctorId: '', status: '' });
  const [notice, setNotice] = useState({ type: 'success', text: (location.state && location.state.notice) || '' });
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState('');
  const [newDate, setNewDate] = useState(todayISO());
  const [newSlot, setNewSlot] = useState('');
  const { data: doctors } = useLoad(() => doctorApi.list(), []);
  const { data: list, error, reload } = useLoad(
    () => appointmentApi.list(filters),
    [filters.date, filters.doctorId, filters.status],
  );

  const close = () => { setAction(null); setReason(''); setNewSlot(''); };

  const submit = async () => {
    try {
      if (action.type === 'cancel') {
        if (reason.trim().length < 3) {
          setNotice({ type: 'error', text: 'Enter a reason (at least 3 characters)' });
          return;
        }
        await appointmentApi.cancel(action.appt._id, reason.trim());
        setNotice({ type: 'success', text: `Appointment ${action.appt.appointmentNo} cancelled. The slot is free again.` });
      } else {
        await appointmentApi.reschedule(action.appt._id, { date: newDate, time: newSlot });
        const newDay = formatDate(noonOf(newDate));
        setNotice({ type: 'success', text: `Appointment ${action.appt.appointmentNo} moved to ${newDay} at ${newSlot}.` });
      }
      close();
      reload();
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title={isReception ? 'Appointments' : 'My appointments'} subtitle="Reschedule or cancel upcoming visits">
        <Link to="/doctors" className="btn btn-primary">+ New appointment</Link>
      </PageHeader>
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      <Alert type="error">{error}</Alert>
      <div className="toolbar">
        <input aria-label="Date" type="date" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} />
        {isReception && (
          <select aria-label="Doctor" value={filters.doctorId} onChange={(e) => setFilters({ ...filters, doctorId: e.target.value })}>
            <option value="">All doctors</option>
            {(doctors || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        )}
        <select aria-label="Status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          {STATUSES.map((s) => <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>)}
        </select>
        {filters.date && <button type="button" className="btn btn-ghost" onClick={() => setFilters({ ...filters, date: '' })}>All dates</button>}
      </div>
      <div className="card no-pad">
        {list && list.length === 0 && <EmptyState>No appointments found.</EmptyState>}
        {list && list.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Date</th>
                <th>Time</th>
                {isReception && <th>Patient</th>}
                <th>Doctor</th>
                <th>Reason</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a._id}>
                  <td className="mono">{a.appointmentNo}</td>
                  <td>{formatDate(a.dateTime)}</td>
                  <td>{formatTime(a.dateTime)}</td>
                  {isReception && <td>{a.patientId ? a.patientId.name : '-'}</td>}
                  <td>{a.doctorId ? a.doctorId.name : '-'}</td>
                  <td>{a.reason || '-'}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="right nowrap">
                    {OPEN.includes(a.status) && (
                      <>
                        <button type="button" className="btn btn-small" onClick={() => { setAction({ type: 'reschedule', appt: a }); setNewDate(todayISO()); }}>Reschedule</button>
                        {' '}
                        <button type="button" className="btn btn-small btn-danger" onClick={() => setAction({ type: 'cancel', appt: a })}>Cancel</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {action && (
        <Modal title={`${action.type === 'cancel' ? 'Cancel' : 'Reschedule'} ${action.appt.appointmentNo}`} onClose={close}>
          {action.type === 'cancel' ? (
            <div className="field">
              <label htmlFor="cancel-reason">Reason for cancelling *</label>
              <textarea id="cancel-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          ) : (
            <SlotPicker doctorId={action.appt.doctorId._id} date={newDate} onDateChange={setNewDate} value={newSlot} onChange={setNewSlot} />
          )}
          <div className="row-end">
            <button type="button" className="btn btn-ghost" onClick={close}>Back</button>
            <button type="button" className={`btn ${action.type === 'cancel' ? 'btn-danger' : 'btn-primary'}`} disabled={action.type === 'reschedule' && !newSlot} onClick={submit}>
              {action.type === 'cancel' ? 'Cancel appointment' : 'Confirm new time'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
