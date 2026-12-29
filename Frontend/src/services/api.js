import axios from 'axios';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../utils/constants';

const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

const api = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(callback) {
  onUnauthorizedCallback = callback;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function decodeTokenExpiry(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  if (!token) return true;
  const expMs = decodeTokenExpiry(token);
  if (!expMs) return false;
  return Date.now() >= expMs - 10000;
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

// Attach JWT Bearer token to every protected request
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    const url = config.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');

    if (token && !isAuthRoute) {
      if (isTokenExpired(token)) {
        clearStoredSession();
        if (typeof onUnauthorizedCallback === 'function') {
          onUnauthorizedCallback('Your session has expired. Please sign in again.');
        }
        return Promise.reject(
          Object.assign(new Error('Session expired'), {
            response: { status: 401, data: { message: 'Session expired. Please sign in again.' } },
          })
        );
      }
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired/invalid tokens globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthRoute) {
      clearStoredSession();
      if (typeof onUnauthorizedCallback === 'function') {
        onUnauthorizedCallback(
          error.response?.data?.message || 'Your session has expired. Please sign in again.'
        );
      }
    }
    return Promise.reject(error);
  }
);

export default api;
