/**
 * Pick a patient, preview unbilled services and generate a bill (UC-12 steps 1-2, A2).
 * @module pages/billing/NewBillPanel
 */
import { useEffect, useState } from 'react';
import { billingApi } from '../../api';
import { errorMessage } from '../../api/client';
import Alert from '../../components/Alert';
import PatientPicker from '../appointments/PatientPicker';
import { formatMoney } from '../../utils/format';

/**
 * @param {{onCreated: Function}} props - Called with the new bill.
 * @returns {JSX.Element} Panel.
 */
export default function NewBillPanel({ onCreated }) {
  const [patient, setPatient] = useState(null);
  const [items, setItems] = useState(null);
  const [discount, setDiscount] = useState('0');
  const [error, setError] = useState('');

  useEffect(() => {
    setItems(null);
    setError('');
    if (patient) {
      billingApi.unbilled(patient._id).then(setItems).catch((err) => setError(errorMessage(err)));
    }
  }, [patient]);

  const subtotal = (items || []).reduce((s, i) => s + i.amount, 0);
  const d = Number(discount) || 0;

  const generate = async () => {
    if (d < 0 || d > subtotal) {
      setError('Discount must be between 0 and the subtotal');
      return;
    }
    try {
      const bill = await billingApi.generate({ patientId: patient._id, discount: d });
      setPatient(null);
      setDiscount('0');
      onCreated(bill);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section className="card">
      <h3>Generate bill</h3>
      <PatientPicker value={patient} onChange={setPatient} />
      <Alert type="error">{error}</Alert>
      {items && items.length === 0 && <p className="muted">No completed services waiting to be billed.</p>}
      {items && items.length > 0 && (
        <>
          <table className="table compact">
            <tbody>
              {items.map((i) => (
                <tr key={i.refId}>
                  <td>{i.description}</td>
                  <td className="right">{formatMoney(i.amount)}</td>
                </tr>
              ))}
              <tr>
                <td><strong>Subtotal</strong></td>
                <td className="right"><strong>{formatMoney(subtotal)}</strong></td>
              </tr>
            </tbody>
          </table>
          <div className="toolbar">
            <label htmlFor="discount">Authorized discount (Tk)</label>
            <input id="discount" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            <strong>{`Total ${formatMoney(Math.max(0, subtotal - d))}`}</strong>
          </div>
          <button type="button" className="btn btn-primary" onClick={generate}>Generate bill</button>
        </>
      )}
    </section>
  );
}
