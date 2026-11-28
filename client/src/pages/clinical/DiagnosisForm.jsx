/**
 * Diagnosis and vital signs form (F-08, UC-08).
 * @module pages/clinical/DiagnosisForm
 */
import { useState } from 'react';
import { diagnosisApi } from '../../api';
import { errorMessage } from '../../api/client';
import Alert from '../../components/Alert';

/** Allowed vital sign ranges, same as the server (FR-08). */
export const VITAL_RANGES = Object.freeze({
  temperatureC: [30, 45],
  pulseBpm: [20, 250],
  weightKg: [0.5, 400],
  heightCm: [30, 260],
});

const EMPTY = {
  chiefComplaint: '',
  symptoms: '',
  findings: '',
  diagnosisText: '',
  icd10Code: '',
  temperatureC: '',
  bloodPressure: '',
  pulseBpm: '',
  weightKg: '',
  heightCm: '',
};

/**
 * Checks required fields and vital ranges.
 * @param {object} form - Form values.
 * @returns {Object<string, string>} Field errors.
 */
export function validateDiagnosis(form) {
  const errors = {};
  if (!form.chiefComplaint.trim()) {
    errors.chiefComplaint = 'Chief complaint is required';
  }
  if (!form.diagnosisText.trim()) {
    errors.diagnosisText = 'Diagnosis is required';
  }
  Object.entries(VITAL_RANGES).forEach(([key, [min, max]]) => {
    if (form[key] !== '' && (Number.isNaN(Number(form[key])) || form[key] < min || form[key] > max)) {
      errors[key] = `Must be between ${min} and ${max}`;
    }
  });
  if (form.bloodPressure && !/^\d{2,3}\/\d{2,3}$/.test(form.bloodPressure)) {
    errors.bloodPressure = 'Use the form 120/80';
  }
  if (form.icd10Code && !/^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$/.test(form.icd10Code)) {
    errors.icd10Code = 'ICD-10 code must look like J02.9';
  }
  return errors;
}

/**
 * Builds the API body; empty vitals are left out.
 * @param {object} form - Form values.
 * @param {object} appointment - Appointment with _id and patientId.
 * @returns {object} Request body.
 */
export function toDiagnosisBody(form, appointment) {
  const vitals = {};
  ['temperatureC', 'pulseBpm', 'weightKg', 'heightCm'].forEach((k) => {
    if (form[k] !== '') {
      vitals[k] = Number(form[k]);
    }
  });
  if (form.bloodPressure) {
    vitals.bloodPressure = form.bloodPressure;
  }
  return {
    patientId: appointment.patientId._id || appointment.patientId,
    appointmentId: appointment._id,
    chiefComplaint: form.chiefComplaint.trim(),
    symptoms: form.symptoms.trim(),
    findings: form.findings.trim(),
    diagnosisText: form.diagnosisText.trim(),
    icd10Code: form.icd10Code.trim(),
    vitals,
  };
}

/**
 * @param {{appointment: object, onSaved: Function}} props - The checked-in appointment.
 * @returns {JSX.Element} Form.
 */
export default function DiagnosisForm({ appointment, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    // Clear the field's error as soon as the doctor edits it.
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateDiagnosis(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setBusy(true);
    try {
      onSaved(await diagnosisApi.save(toDiagnosisBody(form, appointment)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (name, label, props = {}) => (
    <div className={`field ${errors[name] ? 'has-error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      {props.rows
        ? <textarea id={name} name={name} value={form[name]} onChange={change} rows={props.rows} />
        : <input id={name} name={name} value={form[name]} onChange={change} {...props} />}
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      <h3>Record diagnosis</h3>
      <Alert type="error">{error}</Alert>
      <div className="vitals">
        {field('temperatureC', 'Temp (°C)', { type: 'number', step: '0.1' })}
        {field('bloodPressure', 'BP (mmHg)', { placeholder: '120/80' })}
        {field('pulseBpm', 'Pulse (bpm)', { type: 'number' })}
        {field('weightKg', 'Weight (kg)', { type: 'number', step: '0.1' })}
        {field('heightCm', 'Height (cm)', { type: 'number' })}
      </div>
      {field('chiefComplaint', 'Chief complaint *')}
      <div className="grid-2">
        {field('symptoms', 'Symptoms', { rows: 2 })}
        {field('findings', 'Examination findings', { rows: 2 })}
      </div>
      <div className="grid-2-1">
        {field('diagnosisText', 'Diagnosis *')}
        {field('icd10Code', 'ICD-10 code', { placeholder: 'J02.9' })}
      </div>
      <div className="row-end">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save diagnosis'}</button>
      </div>
    </form>
  );
}
