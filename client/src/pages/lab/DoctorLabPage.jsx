/**
 * Doctor's view of the lab tests they requested and their results (F-10, F-11).
 * @module pages/lab/DoctorLabPage
 */
import { useState } from 'react';
import { labApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate } from '../../utils/format';

/**
 * @returns {JSX.Element} Lab requests page for doctors.
 */
export default function DoctorLabPage() {
  const [notice, setNotice] = useState({});
  const { data: list, error, reload } = useLoad(() => labApi.list({}), []);

  const cancel = async (r) => {
    try {
      await labApi.cancel(r._id);
      setNotice({ type: 'success', text: `${r.testId.testName} cancelled.` });
      reload();
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title="Lab requests" subtitle="Tests you requested and their verified results" />
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      <Alert type="error">{error}</Alert>
      <div className="card no-pad">
        {list && list.length === 0 && <EmptyState>No lab requests yet.</EmptyState>}
        {list && list.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Patient</th>
                <th>Test</th>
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
                  <td>{r.patientId.name}</td>
                  <td>{r.testId.testName}</td>
                  <td><StatusBadge status={r.urgency} /></td>
                  <td><StatusBadge status={r.status} /></td>
                  <td>
                    {r.status === 'COMPLETED' && r.result
                      ? <span className={r.result.isAbnormal ? 'tag-danger' : ''}>{`${r.result.resultValue} ${r.result.unit}`}</span>
                      : '-'}
                    {r.result && r.result.remarks && <div className="muted small">{r.result.remarks}</div>}
                  </td>
                  <td className="right">
                    {r.status === 'REQUESTED' && <button type="button" className="btn btn-small btn-ghost" onClick={() => cancel(r)}>Cancel</button>}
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
