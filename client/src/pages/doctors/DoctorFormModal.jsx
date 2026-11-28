/**
 * Add or edit a doctor with weekly availability (UC-03).
 * @module pages/doctors/DoctorFormModal
 */
import { useState } from 'react';
import { doctorApi } from '../../api';
import { errorMessage } from '../../api/client';
import Modal from '../../components/Modal';
import Alert from '../../components/Alert';
import { DAY_NAMES } from '../../utils/format';

const EMPTY_ROW = {
  dayOfWeek: 0, startTime: '09:00', endTime: '13:00', slotMinutes: 15,
};

/**
 * Checks the doctor form; mirrors server validation.
 * @param {object} form - Form values.
 * @param {boolean} isNew - Whether login fields are required.
 * @returns {string} First problem, or empty string.
 */
export function validateDoctor(form, isNew) {
  if (!form.name.trim() || !form.specialization.trim() || !form.department.trim()) {
    return 'Name, specialization and department are required';
  }
  if (!form.registrationNo.trim()) {
    return 'Registration number is required';
  }
  if (isNew && (form.username.length < 3 || form.password.length < 6)) {
    return 'Username needs 3+ characters and password 6+ characters';
  }
  const bad = form.availability.find((r) => r.endTime <= r.startTime);
  return bad ? `End time must be after start time on ${DAY_NAMES[bad.dayOfWeek]}` : '';
}

/**
 * @param {{doctor: object, onClose: Function, onSaved: Function}} props - Doctor to edit.
 * @returns {JSX.Element} Dialog.
 */
export default function DoctorFormModal({ doctor, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    name: doctor ? doctor.name : '',
    specialization: doctor ? doctor.specialization : '',
    department: doctor ? doctor.department : '',
    qualification: doctor ? doctor.qualification : '',
    registrationNo: doctor ? doctor.registrationNo : '',
    consultationFee: doctor ? doctor.consultationFee : 800,
    username: '',
    password: '',
    availability: doctor
      ? doctor.availability.map(({
        dayOfWeek, startTime, endTime, slotMinutes,
      }) => ({
        dayOfWeek, startTime, endTime, slotMinutes,
      }))
      : [{ ...EMPTY_ROW }],
  }));
  const [error, setError] = useState('');

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const changeRow = (i, key, value) => {
    const rows = form.availability.map((r, idx) => (idx === i ? { ...r, [key]: value } : r));
    setForm({ ...form, availability: rows });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validateDoctor(form, !doctor);
    if (problem) {
      setError(problem);
      return;
    }
    const { username, password, ...profile } = form;
    const body = { ...profile, consultationFee: Number(form.consultationFee) };
    try {
      const saved = doctor
        ? await doctorApi.update(doctor._id, body)
        : await doctorApi.create({ ...body, username, password });
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const text = (name, label, type = 'text') => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} value={form[name]} onChange={change} />
    </div>
  );

  return (
    <Modal title={doctor ? `Edit ${doctor.name}` : 'Add doctor'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <Alert type="error">{error}</Alert>
        <div className="grid-2">
          {text('name', 'Full name *')}
          {text('specialization', 'Specialization *')}
          {text('department', 'Department *')}
          {text('qualification', 'Qualification')}
          {text('registrationNo', 'BMDC registration no. *')}
          {text('consultationFee', 'Consultation fee (Tk)', 'number')}
          {!doctor && text('username', 'Login username *')}
          {!doctor && text('password', 'Login password *', 'password')}
        </div>
        <h4>Weekly availability</h4>
        {form.availability.map((row, i) => (
          // Rows have no ID until saved; their position is their identity here.
          // eslint-disable-next-line react/no-array-index-key
          <div className="avail-row" key={i}>
            <select aria-label="Day" value={row.dayOfWeek} onChange={(e) => changeRow(i, 'dayOfWeek', Number(e.target.value))}>
              {DAY_NAMES.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
            </select>
            <input aria-label="Start time" type="time" value={row.startTime} onChange={(e) => changeRow(i, 'startTime', e.target.value)} />
            <input aria-label="End time" type="time" value={row.endTime} onChange={(e) => changeRow(i, 'endTime', e.target.value)} />
            <select aria-label="Slot length" value={row.slotMinutes} onChange={(e) => changeRow(i, 'slotMinutes', Number(e.target.value))}>
              {[10, 15, 20, 30].map((m) => <option key={m} value={m}>{`${m} min`}</option>)}
            </select>
            <button type="button" className="btn btn-small btn-ghost" onClick={() => setForm({ ...form, availability: form.availability.filter((_, idx) => idx !== i) })}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn btn-small" onClick={() => setForm({ ...form, availability: [...form.availability, { ...EMPTY_ROW }] })}>+ Add day</button>
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save doctor</button>
        </div>
      </form>
    </Modal>
  );
}
