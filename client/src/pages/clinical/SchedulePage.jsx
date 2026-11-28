/**
 * Doctor's appointment schedule with check-in and no-show (F-07, UC-07).
 * @module pages/clinical/SchedulePage
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { appointmentApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import {
  ageFrom, formatDate, noonOf, formatTime, todayISO,
} from '../../utils/format';

const FILTERS = ['', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'NO_SHOW', 'CANCELLED'];

/**
 * @returns {JSX.Element} Schedule page.
 */
export default function SchedulePage() {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayISO());
  const [status, setStatus] = useState('');
  const [notice, setNotice] = useState({});
  const { data: list, error, reload } = useLoad(
    () => appointmentApi.schedule({ date, status }),
    [date, status],
  );

  const setVisitStatus = async (appt, next) => {
    try {
      await appointmentApi.setStatus(appt._id, next);
      setNotice({ type: 'success', text: `${appt.patientId.name} marked ${next === 'CHECKED_IN' ? 'checked in' : 'no-show'}.` });
      reload();
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  const counts = (list || []).reduce(
    (acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }),
    {},
  );

  return (
    <>
      <PageHeader title="My schedule" subtitle={`Appointments for ${formatDate(noonOf(date))}`} />
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      <Alert type="error">{error}</Alert>
      <div className="toolbar">
        <button type="button" className="btn btn-ghost" onClick={() => setDate(todayISO())}>Today</button>
        <input aria-label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {FILTERS.map((s) => <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>)}
        </select>
        <span className="muted small">
          {`${(list || []).length} total · ${counts.CHECKED_IN || 0} waiting · ${counts.COMPLETED || 0} seen`}
        </span>
      </div>
      <div className="card no-pad">
        {list && list.length === 0 && <EmptyState>No appointments found.</EmptyState>}
        {list && list.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Patient</th>
                <th>Age / Gender</th>
                <th>Reason</th>
                <th>Allergies</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a._id}>
                  <td className="mono">{formatTime(a.dateTime)}</td>
                  <td>
                    <strong>{a.patientId.name}</strong>
                    <div className="muted small">{a.patientId.patientNo}</div>
                  </td>
                  <td>{`${ageFrom(a.patientId.dateOfBirth)} y / ${a.patientId.gender}`}</td>
                  <td>{a.reason || '-'}</td>
                  <td>{a.patientId.allergies.length ? <span className="tag-danger">{a.patientId.allergies.join(', ')}</span> : 'None'}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="right nowrap">
                    {a.status === 'CONFIRMED' && (
                      <>
                        <button type="button" className="btn btn-small btn-primary" onClick={() => setVisitStatus(a, 'CHECKED_IN')}>Check in</button>
                        {' '}
                        <button type="button" className="btn btn-small btn-ghost" onClick={() => setVisitStatus(a, 'NO_SHOW')}>No-show</button>
                      </>
                    )}
                    {a.status === 'CHECKED_IN' && (
                      <button type="button" className="btn btn-small btn-primary" onClick={() => navigate(`/consult/${a._id}`)}>Start consultation</button>
                    )}
                    {a.status === 'COMPLETED' && (
                      <button type="button" className="btn btn-small" onClick={() => navigate(`/consult/${a._id}`)}>View visit</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
