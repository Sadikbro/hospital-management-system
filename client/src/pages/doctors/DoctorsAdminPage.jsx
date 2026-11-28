/**
 * Administrator's doctor management (F-03).
 * @module pages/doctors/DoctorsAdminPage
 */
import { useState } from 'react';
import { doctorApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import DoctorFormModal from './DoctorFormModal';
import { DAY_NAMES, formatMoney } from '../../utils/format';

/**
 * Short summary of weekly hours, for example "Sun, Mon 09:00-13:00".
 * @param {object[]} rows - Availability rows.
 * @returns {string} Summary.
 */
export function availabilitySummary(rows) {
  if (!rows || rows.length === 0) {
    return 'No hours set';
  }
  const groups = {};
  rows.forEach((r) => {
    const key = `${r.startTime}-${r.endTime}`;
    groups[key] = [...(groups[key] || []), DAY_NAMES[r.dayOfWeek]];
  });
  return Object.entries(groups).map(([time, days]) => `${days.join(', ')} ${time}`).join('; ');
}

/**
 * @returns {JSX.Element} Doctors admin page.
 */
export default function DoctorsAdminPage() {
  const [editing, setEditing] = useState(undefined);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const { data: doctors, error, reload } = useLoad(() => doctorApi.list({ all: true }), []);

  const toggleActive = async (d) => {
    const verb = d.active ? 'Deactivate' : 'Reactivate';
    if (!window.confirm(`${verb} ${d.name}? ${d.active ? 'They will be hidden from booking.' : ''}`)) {
      return;
    }
    try {
      await doctorApi.update(d._id, { active: !d.active });
      setNotice({ type: 'success', text: `${d.name} ${d.active ? 'deactivated' : 'reactivated'}.` });
      reload();
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title="Doctor management" subtitle="Add doctors, set working hours and deactivate accounts">
        <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>+ Add doctor</button>
      </PageHeader>
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      <Alert type="error">{error}</Alert>
      <div className="card no-pad">
        <table className="table">
          <thead>
            <tr>
              <th>Doctor</th>
              <th>Specialization</th>
              <th>Reg. no.</th>
              <th>Fee</th>
              <th>Weekly hours</th>
              <th>Status</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {(doctors || []).map((d) => (
              <tr key={d._id} className={d.active ? '' : 'row-muted'}>
                <td>
                  <strong>{d.name}</strong>
                  <div className="muted small">{d.qualification}</div>
                </td>
                <td>{`${d.specialization} (${d.department})`}</td>
                <td className="mono">{d.registrationNo}</td>
                <td>{formatMoney(d.consultationFee)}</td>
                <td className="small">{availabilitySummary(d.availability)}</td>
                <td><span className={`badge ${d.active ? 'badge-ok' : 'badge-muted'}`}>{d.active ? 'Active' : 'Inactive'}</span></td>
                <td className="right nowrap">
                  <button type="button" className="btn btn-small" onClick={() => setEditing(d)}>Edit</button>
                  {' '}
                  <button type="button" className="btn btn-small btn-ghost" onClick={() => toggleActive(d)}>{d.active ? 'Deactivate' : 'Activate'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing !== undefined && (
        <DoctorFormModal
          doctor={editing}
          onClose={() => setEditing(undefined)}
          onSaved={(d) => { setEditing(undefined); setNotice({ type: 'success', text: `${d.name} saved.` }); reload(); }}
        />
      )}
    </>
  );
}
