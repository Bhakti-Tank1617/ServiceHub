import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import {
  clearStoredSession,
  isTokenExpired,
  setUnauthorizedHandler,
} from '../services/api';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../utils/constants';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

function readInitialSession() {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    const userRaw = localStorage.getItem(USER_STORAGE_KEY);
    const user = userRaw ? JSON.parse(userRaw) : null;

    if (!token || !user || isTokenExpired(token)) {
      clearStoredSession();
      return { token: '', user: null };
    }
    return { token, user };
  } catch {
    clearStoredSession();
    return { token: '', user: null };
  }
}

export function AuthProvider({ children }) {
  const toast = useToast();
  const [session, setSession] = useState({ token: '', user: null });
  const [isInitializing, setIsInitializing] = useState(true);

  const logout = useCallback((silent = false) => {
    clearStoredSession();
    setSession({ token: '', user: null });
    if (!silent) {
      toast.info('Signed out', 'Your session has been ended.');
    }
  }, [toast]);

  // Verify stored session immediately on mount before protected routes render
  useEffect(() => {
    const initial = readInitialSession();
    setSession(initial);
    setIsInitializing(false);
  }, []);

  // Register global 401 handler for expired/invalid JWTs
  useEffect(() => {
    setUnauthorizedHandler((message) => {
      setSession({ token: '', user: null });
      toast.error('Session expired', message);
    });
    return () => setUnauthorizedHandler(null);
  }, [toast]);

  const login = useCallback(async ({ email, password }) => {
    const res = await authService.login({ email, password });
    const { token, data: user } = res;
    if (!token || !user) {
      throw new Error('Unexpected authentication response from server.');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    setSession({ token, user });
    return user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    return authService.register({ name, email, password });
  }, []);

  const value = {
    token: session.token,
    user: session.user,
    isAuthenticated: Boolean(session.token && session.user),
    isAdmin: session.user?.role === 'admin',
    isTechnician: session.user?.role === 'technician',
    isInitializing,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
