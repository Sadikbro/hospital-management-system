/**
 * Login page (F-01). Shows clear errors for wrong credentials and locked accounts.
 * @module pages/auth/LoginPage
 */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { errorMessage } from '../../api/client';
import Alert from '../../components/Alert';

const DEMO_ACCOUNTS = ['admin', 'reception', 'doctor', 'patient', 'labtech', 'billing'];

/**
 * @returns {JSX.Element} Login form.
 */
export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError('Enter your username and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(form.username.trim(), form.password);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="auth-page">
      <div className="auth-art">
        <div className="brand brand-lg">
          <span className="brand-mark" aria-hidden="true">+</span>
          <div>
            <strong>CarePoint</strong>
            <small>Hospital Management System</small>
          </div>
        </div>
        <p>Appointments, consultations, prescriptions, lab results and billing in one place.</p>
      </div>
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Sign in</h1>
        <p className="muted">Use your hospital account.</p>
        <Alert type="error">{error}</Alert>
        <label htmlFor="username">Username</label>
        <input id="username" name="username" value={form.username} onChange={change} autoComplete="username" />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" value={form.password} onChange={change} autoComplete="current-password" />
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
        <p className="muted small">
          New patient?
          {' '}
          <Link to="/register">Create an account</Link>
        </p>
        <details className="demo">
          <summary>Demo accounts (password: password123)</summary>
          <div className="demo-list">
            {DEMO_ACCOUNTS.map((name) => (
              <button key={name} type="button" className="chip" onClick={() => setForm({ username: name, password: 'password123' })}>
                {name}
              </button>
            ))}
          </div>
        </details>
      </form>
    </div>
  );
}
