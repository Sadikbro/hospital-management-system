/**
 * Printable bill and payment receipt (UC-12 step 4).
 * @module pages/billing/ReceiptPage
 */
import { useParams } from 'react-router-dom';
import { billingApi } from '../../api';
import useLoad from '../../utils/useLoad';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatMoney, statusLabel } from '../../utils/format';

/**
 * @returns {JSX.Element} Receipt.
 */
export default function ReceiptPage() {
  const { id } = useParams();
  const { data, error } = useLoad(() => billingApi.get(id), [id]);
  if (error) {
    return <Alert type="error">{error}</Alert>;
  }
  if (!data) {
    return <p className="muted">Loading...</p>;
  }
  const { bill, payments } = data;
  return (
    <div className="paper">
      <div className="paper-head">
        <div>
          <h2>CarePoint Hospital</h2>
          <p className="muted small">Bill and payment receipt</p>
        </div>
        <div className="right">
          <strong className="mono">{bill.billNo}</strong>
          <div className="small">{formatDate(bill.createdAt)}</div>
          <StatusBadge status={bill.status} />
        </div>
      </div>
      <p>{`Patient: ${bill.patientId.name} (${bill.patientId.patientNo}) · ${bill.patientId.phone}`}</p>
      <table className="table compact">
        <thead>
          <tr>
            <th>Service</th>
            <th className="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((i) => (
            <tr key={`${i.refType}-${i.refId || i.description}`}>
              <td>{i.description}</td>
              <td className="right">{formatMoney(i.amount)}</td>
            </tr>
          ))}
          <tr>
            <td>Subtotal</td>
            <td className="right">{formatMoney(bill.subtotal)}</td>
          </tr>
          <tr>
            <td>Discount</td>
            <td className="right">{`- ${formatMoney(bill.discount)}`}</td>
          </tr>
          <tr>
            <td><strong>Total</strong></td>
            <td className="right"><strong>{formatMoney(bill.total)}</strong></td>
          </tr>
        </tbody>
      </table>
      <h4>Payments</h4>
      {payments.length === 0 && <p className="muted">No payments yet.</p>}
      <ul className="timeline">
        {payments.map((p) => (
          <li key={p._id}>{`${p.receiptNo} · ${formatDate(p.paidAt)} · ${statusLabel(p.method)} · ${formatMoney(p.amount)}`}</li>
        ))}
      </ul>
      <p><strong>{`Balance due: ${formatMoney(bill.balance)}`}</strong></p>
      <div className="row-end no-print">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print receipt</button>
      </div>
    </div>
  );
}
