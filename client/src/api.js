import axios from 'axios';

// Base URL of the backend API. Override with VITE_API_URL in client/.env (read at build time).
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '') + '/api';

const api = axios.create({ baseURL: API_URL });

// Attach the stored JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['x-auth-token'] = token;
  }
  return config;
});

// If the session has expired or the token is invalid, sign the user out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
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
