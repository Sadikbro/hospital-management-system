/**
 * Lab technician's work queue (F-11, UC-11).
 * @module pages/lab/LabQueuePage
 */
import { useState } from 'react';
import { labApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import ResultModal from './ResultModal';
import { formatDate } from '../../utils/format';

const TABS = [
  ['', 'All open'],
  ['REQUESTED', 'Requested'],
  ['SAMPLE_COLLECTED', 'Sample collected'],
  ['IN_PROGRESS', 'In progress'],
  ['COMPLETED', 'Completed'],
];

/**
 * @returns {JSX.Element} Lab queue.
 */
export default function LabQueuePage() {
  const [tab, setTab] = useState('');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState({});
  const { data, error, reload } = useLoad(() => labApi.list(tab ? { status: tab } : {}), [tab]);
  const list = (data || []).filter((r) => tab || !['COMPLETED', 'CANCELLED'].includes(r.status));

  const run = async (fn, text) => {
    try {
      await fn();
      setNotice({ type: 'success', text });
      setEditing(null);
      reload();
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  const reject = (r) => {
    const reason = window.prompt('Why is the sample rejected?');
    if (reason) {
      run(() => labApi.reject(r._id, reason), 'Sample rejected. The request is back in the queue for a new sample.');
    }
  };

  return (
    <>
      <PageHeader title="Lab work queue" subtitle="Collect samples, enter results and verify them" />
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      <Alert type="error">{error}</Alert>
      <div className="tabs" role="tablist">
        {TABS.map(([value, label]) => (
          <button key={label} type="button" role="tab" aria-selected={tab === value} className={`tab ${tab === value ? 'active' : ''}`} onClick={() => setTab(value)}>{label}</button>
        ))}
      </div>
      <div className="card no-pad">
        {list.length === 0 && <EmptyState>Nothing in this queue.</EmptyState>}
        {list.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Requested</th>
                <th>Patient</th>
                <th>Test</th>
                <th>Doctor</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Result</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r._id}>
                  <td>{formatDate(r.createdAt)}</td>
                  <td>
                    {r.patientId.name}
                    <div className="muted small">{r.patientId.patientNo}</div>
                  </td>
                  <td>
                    {r.testId.testName}
                    <div className="muted small">{r.reason}</div>
                  </td>
                  <td>{r.doctorId ? r.doctorId.name : '-'}</td>
                  <td><StatusBadge status={r.urgency} /></td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>{r.result ? <span className={r.result.isAbnormal ? 'tag-danger' : ''}>{`${r.result.resultValue} ${r.result.unit}${r.result.isAbnormal ? ' !' : ''}`}</span> : '-'}</td>
                  <td className="right nowrap">
                    {r.status === 'REQUESTED' && <button type="button" className="btn btn-small btn-primary" onClick={() => run(() => labApi.setStatus(r._id, 'SAMPLE_COLLECTED'), 'Sample marked as collected.')}>Collect sample</button>}
                    {r.status === 'SAMPLE_COLLECTED' && (
                      <>
                        <button type="button" className="btn btn-small btn-primary" onClick={() => run(() => labApi.setStatus(r._id, 'IN_PROGRESS'), 'Test started.')}>Start test</button>
                        {' '}
                        <button type="button" className="btn btn-small btn-ghost" onClick={() => reject(r)}>Reject</button>
                      </>
                    )}
                    {r.status === 'IN_PROGRESS' && (
                      <>
                        <button type="button" className="btn btn-small" onClick={() => setEditing(r)}>{r.result ? 'Correct result' : 'Enter result'}</button>
                        {' '}
                        {r.result && <button type="button" className="btn btn-small btn-primary" onClick={() => run(() => labApi.verify(r._id), 'Result verified. The doctor can now see it.')}>Verify</button>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editing && (
        <ResultModal request={editing} onClose={() => setEditing(null)} onSubmit={(form) => run(() => labApi.enterResult(editing._id, form), 'Result saved. Verify it to release it to the doctor.')} />
      )}
    </>
  );
}
