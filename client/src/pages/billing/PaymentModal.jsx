/**
 * Record a payment against a bill (UC-12 steps 3-4, A1).
 * @module pages/billing/PaymentModal
 */
import { useState } from 'react';
import Modal from '../../components/Modal';
import { formatMoney } from '../../utils/format';

export const METHODS = [['CASH', 'Cash'], ['CARD', 'Card'], ['MOBILE_BANKING', 'Mobile banking (bKash/Nagad)']];

/**
 * Checks a payment amount against the balance.
 * @param {string|number} amount - Entered amount.
 * @param {number} balance - Amount due.
 * @returns {string} Problem, or empty string.
 */
export function validatePayment(amount, balance) {
  const n = Number(amount);
  if (!amount || Number.isNaN(n) || n <= 0) {
    return 'Amount must be more than 0';
  }
  if (n > balance) {
    return `Amount cannot be more than the balance (${formatMoney(balance)})`;
  }
  return '';
}

/**
 * @param {{bill: object, onClose: Function, onSubmit: Function}} props - Bill to pay.
 * @returns {JSX.Element} Dialog.
 */
export default function PaymentModal({ bill, onClose, onSubmit }) {
  const [amount, setAmount] = useState(String(bill.balance));
  const [method, setMethod] = useState('CASH');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const problem = validatePayment(amount, bill.balance);
    setError(problem);
    if (!problem) {
      onSubmit({ amount: Number(amount), method });
    }
  };

  return (
    <Modal title={`Payment for ${bill.billNo}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p>
          {`Total ${formatMoney(bill.total)} · Paid ${formatMoney(bill.paid)} · `}
          <strong>{`Balance ${formatMoney(bill.balance)}`}</strong>
        </p>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="grid-2">
          <div className="field">
            <label htmlFor="amount">Amount (Tk)</label>
            <input id="amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="method">Method</label>
            <select id="method" value={method} onChange={(e) => setMethod(e.target.value)}>
              {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Record payment</button>
        </div>
      </form>
    </Modal>
  );
}
