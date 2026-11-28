/**
 * App shell: sidebar with the role's menu and a top bar with the user.
 * @module components/Layout
 */
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/format';
import NAV from './navigation';

/**
 * @returns {JSX.Element} Layout with the current page in the outlet.
 */
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV[user.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">+</span>
          <div>
            <strong>CarePoint</strong>
            <small>Hospital Management</small>
          </div>
        </div>
        <nav>
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link">
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="role-chip">{ROLE_LABELS[user.role]}</span>
          <div className="user-box">
            <span>{user.name}</span>
            <button type="button" className="btn btn-ghost" onClick={handleLogout}>Log out</button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
