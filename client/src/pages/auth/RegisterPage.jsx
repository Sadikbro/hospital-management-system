/**
 * Patient self-registration (F-02, UC-02 self-registration).
 * @module pages/auth/RegisterPage
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api';
import { errorMessage } from '../../api/client';
import Alert from '../../components/Alert';
import PatientFields, { EMPTY_PATIENT, toPatientBody, validatePatient } from '../patients/PatientFields';

/**
 * @returns {JSX.Element} Registration form.
 */
export default function RegisterPage() {
  const [form, setForm] = useState({ ...EMPTY_PATIENT, username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validatePatient(form);
    if (!/^[a-zA-Z0-9]{3,30}$/.test(form.username)) {
      found.username = 'Use 3 to 30 letters or digits';
    }
    if (form.password.length < 6) {
      found.password = 'Password must be at least 6 characters';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    try {
      const res = await authApi.register({
        ...toPatientBody(form), username: form.username, password: form.password,
      });
      setMessage({ type: 'success', text: `${res.message}. You can now sign in.` });
    } catch (err) {
      setMessage({ type: 'error', text: errorMessage(err) });
    }
  };

  return (
    <div className="auth-page single">
      <form className="auth-card wide" onSubmit={handleSubmit} noValidate>
        <h1>Patient registration</h1>
        <Alert type={message.type}>{message.text}</Alert>
        <PatientFields form={form} errors={errors} onChange={change} />
        <div className="grid-2">
          <div className={`field ${errors.username ? 'has-error' : ''}`}>
            <label htmlFor="username">Username *</label>
            <input id="username" name="username" value={form.username} onChange={change} />
            {errors.username && <span className="field-error">{errors.username}</span>}
          </div>
          <div className={`field ${errors.password ? 'has-error' : ''}`}>
            <label htmlFor="password">Password *</label>
            <input id="password" name="password" type="password" value={form.password} onChange={change} />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>
        </div>
        <div className="row-end">
          <Link to="/login" className="btn btn-ghost">Back to sign in</Link>
          <button type="submit" className="btn btn-primary">Register</button>
        </div>
      </form>
    </div>
  );
}
