/**
 * Patient's own bills.
 * @module pages/me/MyBillsPage
 */
import { Link } from 'react-router-dom';
import { billingApi } from '../../api';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { formatDate, formatMoney } from '../../utils/format';

/**
 * @returns {JSX.Element} My bills page.
 */
export default function MyBillsPage() {
  const { data: bills, error } = useLoad(() => billingApi.list({}), []);
  return (
    <>
      <PageHeader title="My bills" subtitle="Pay at the hospital billing counter" />
      <Alert type="error">{error}</Alert>
      <div className="card no-pad">
        {bills && bills.length === 0 && <EmptyState>You have no bills.</EmptyState>}
        {bills && bills.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Bill</th>
                <th>Date</th>
                <th>Total</th>
                <th>Balance</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b._id}>
                  <td className="mono">{b.billNo}</td>
                  <td>{formatDate(b.createdAt)}</td>
                  <td>{formatMoney(b.total)}</td>
                  <td>{formatMoney(b.balance)}</td>
                  <td><StatusBadge status={b.status} /></td>
                  <td className="right"><Link className="btn btn-small" to={`/bills/${b._id}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
