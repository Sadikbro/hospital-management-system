/**
 * Enter or correct a lab result (UC-11 step 3, A1).
 * @module pages/lab/ResultModal
 */
import { useState } from 'react';
import Modal from '../../components/Modal';

/**
 * @param {{request: object, onClose: Function, onSubmit: Function}} props - Lab request.
 * @returns {JSX.Element} Dialog.
 */
export default function ResultModal({ request, onClose, onSubmit }) {
  const test = request.testId;
  const [form, setForm] = useState({
    resultValue: request.result ? request.result.resultValue : '',
    unit: request.result ? request.result.unit : test.unit,
    remarks: request.result ? request.result.remarks : '',
  });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!form.resultValue.trim()) {
      setError('Result value is required');
      return;
    }
    onSubmit(form);
  };

  return (
    <Modal title={`Result: ${test.testName}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="muted small">{`Patient: ${request.patientId.name} · Reference range: ${test.referenceRange.text || 'n/a'}`}</p>
        {error && <p className="field-error">{error}</p>}
        <div className="grid-2">
          <div className="field">
            <label htmlFor="resultValue">Result value *</label>
            <input id="resultValue" value={form.resultValue} onChange={(e) => setForm({ ...form, resultValue: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="unit">Unit</label>
            <input id="unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="remarks">Remarks</label>
          <textarea id="remarks" rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
        </div>
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save result</button>
        </div>
      </form>
    </Modal>
  );
}
