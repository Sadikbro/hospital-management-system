/**
 * Guards a route by login and role (F-01, BR-01).
 * @module components/ProtectedRoute
 */
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * @param {{roles: string[], children: React.ReactNode}} props - Allowed roles.
 * @returns {JSX.Element} The page, or a redirect.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="center muted">Loading...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
