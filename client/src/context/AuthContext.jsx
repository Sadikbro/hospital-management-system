/**
 * Holds the logged-in user and exposes login and logout.
 * @module context/AuthContext
 */
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { authApi } from '../api';
import { TOKEN_KEY } from '../api/client';

const AuthContext = createContext(null);

/**
 * Provides auth state to the app.
 * @param {{children: React.ReactNode}} props - Children.
 * @returns {JSX.Element} Provider.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      return;
    }
    authApi.me()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (username, password) => {
    const result = await authApi.login(username, password);
    localStorage.setItem(TOKEN_KEY, result.token);
    const profile = await authApi.me();
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    user, loading, login, logout,
  }), [user, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Reads auth state.
 * @returns {{user: object, loading: boolean, login: Function, logout: Function}} Auth state.
 */
export function useAuth() {
  return useContext(AuthContext);
}
