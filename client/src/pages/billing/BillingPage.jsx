/**
 * Billing officer's page: generate bills and take payments (F-12).
 * @module pages/billing/BillingPage
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { billingApi } from '../../api';
import { errorMessage } from '../../api/client';
import useLoad from '../../utils/useLoad';
import PageHeader from '../../components/PageHeader';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import NewBillPanel from './NewBillPanel';
import PaymentModal from './PaymentModal';
import { formatDate, formatMoney } from '../../utils/format';

/**
 * @returns {JSX.Element} Billing page.
 */
export default function BillingPage() {
  const [status, setStatus] = useState('');
  const [paying, setPaying] = useState(null);
  const [notice, setNotice] = useState({});
  const { data: bills, error, reload } = useLoad(() => billingApi.list({ status }), [status]);

  const pay = async (body) => {
    try {
      const { bill, payment } = await billingApi.pay(paying._id, body);
      setNotice({ type: 'success', text: `Payment of ${formatMoney(payment.amount)} recorded. Receipt ${payment.receiptNo}. Bill is now ${bill.status.replace('_', ' ').toLowerCase()}.` });
      setPaying(null);
      reload();
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader title="Billing" subtitle="Generate bills from completed services and record payments" />
      <Alert type={notice.type} onClose={() => setNotice({})}>{notice.text}</Alert>
      <Alert type="error">{error}</Alert>
      <div className="split">
        <NewBillPanel onCreated={(b) => { setNotice({ type: 'success', text: `Bill ${b.billNo} generated for ${formatMoney(b.total)}.` }); reload(); }} />
        <section className="card no-pad">
          <div className="toolbar pad">
            <h3>Bills</h3>
            <select aria-label="Bill status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIALLY_PAID">Partially paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>
          {bills && bills.length === 0 && <EmptyState>No bills.</EmptyState>}
          {bills && bills.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Patient</th>
                  <th>Total</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {bills.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <span className="mono">{b.billNo}</span>
                      <div className="muted small">{formatDate(b.createdAt)}</div>
                    </td>
                    <td>{b.patientId ? b.patientId.name : '-'}</td>
                    <td>{formatMoney(b.total)}</td>
                    <td>{formatMoney(b.balance)}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td className="right nowrap">
                      {b.status !== 'PAID' && <button type="button" className="btn btn-small btn-primary" onClick={() => setPaying(b)}>Take payment</button>}
                      {' '}
                      <Link className="btn btn-small" to={`/bills/${b._id}`}>Receipt</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
      {paying && <PaymentModal bill={paying} onClose={() => setPaying(null)} onSubmit={pay} />}
    </>
  );
}
