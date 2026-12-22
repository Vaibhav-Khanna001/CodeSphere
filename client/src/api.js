import axios from 'axios';

// Base URL of the backend API. Override with VITE_API_URL in client/.env (read at build time).
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '') + '/api';

const api = axios.create({ baseURL: API_URL });

// Free hosting spins idle services down, so the first request after a quiet
// period waits out a cold start of up to a minute. A request still pending this
// long is almost certainly a wake-up rather than a slow network, and the user
// needs telling: without it the page looks hung.
const SLOW_REQUEST_MS = 3000;

let inFlight = 0;
let slowTimer = null;
let isSlow = false;
const slowListeners = new Set();

// Only announce changes: without this, every fast request notifies `false` and
// the banner is told to hide when it was never shown.
const notifySlow = (value) => {
  if (value === isSlow) return;
  isSlow = value;
  slowListeners.forEach((listener) => listener(value));
};

/**
 * Calls listener(true) once any request has been pending for SLOW_REQUEST_MS,
 * then listener(false) when every request has settled.
 * Returns an unsubscribe function.
 */
export const onSlowRequest = (listener) => {
  slowListeners.add(listener);
  return () => slowListeners.delete(listener);
};

const requestSettled = () => {
  if (--inFlight > 0) return;
  clearTimeout(slowTimer);
  notifySlow(false);
};

// Attach the stored JWT to every request.
api.interceptors.request.use((config) => {
  if (++inFlight === 1) {
    slowTimer = setTimeout(() => notifySlow(true), SLOW_REQUEST_MS);
  }
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['x-auth-token'] = token;
  }
  return config;
});

// If the session has expired or the token is invalid, sign the user out.
api.interceptors.response.use(
  (response) => {
    requestSettled();
    return response;
  },
  (error) => {
    requestSettled();
    if (error.response && error.response.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      window.location.assign('/');
    }
    return Promise.reject(error);
  }
);

/** Returns a human-readable message from a failed API request. */
export const getErrorMessage = (error, fallback = 'Server error') => {
  const data = error && error.response && error.response.data;
  if (!data) return error && error.request ? 'Network error: could not reach the server' : fallback;
  if (typeof data === 'string') return data || fallback;
  return data.msg || data.error || data.message || (data.errors && data.errors[0] && data.errors[0].msg) || fallback;
};

export default api;
