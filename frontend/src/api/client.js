import axios from 'axios';
import { getOrCreateSessionKey } from '../utils/format';
import { useAppStore } from '../store/useAppStore';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const SAFE_METHODS = new Set(['get', 'head', 'options']);

api.interceptors.request.use((config) => {
  config.headers['X-Session-Key'] = getOrCreateSessionKey();
  config._startTime = Date.now();
  config._slowTimer = setTimeout(() => {
    if (navigator.onLine) {
      useAppStore.getState().setNetworkState('slow');
    }
  }, 2600);
  return config;
});

let isRefreshing = false;

api.interceptors.response.use(
  (response) => {
    if (response.config._slowTimer) clearTimeout(response.config._slowTimer);
    if (navigator.onLine) {
      useAppStore.getState().setNetworkState('online');
    }
    return response;
  },
  async (error) => {
    const config = error.config || {};
    if (config._slowTimer) clearTimeout(config._slowTimer);

    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }

    if (!navigator.onLine) {
      useAppStore.getState().setNetworkState('offline');
    }

    const status = error.response?.status;
    const method = (config.method || 'get').toLowerCase();

    // Refresh cookie JWT once on 401 for non-auth endpoints
    if (
      status === 401 &&
      !config._retryAuth &&
      !config.url?.includes('/auth/login/') &&
      !config.url?.includes('/auth/token/refresh/')
    ) {
      if (!isRefreshing) {
        isRefreshing = true;
        config._retryAuth = true;
        try {
          await api.post('/auth/token/refresh/');
          isRefreshing = false;
          return api(config);
        } catch {
          isRefreshing = false;
          useAppStore.getState().clearUser();
        }
      }
    }

    // Retry ONLY safe read requests with exponential backoff + jitter
    const shouldRetry =
      SAFE_METHODS.has(method) &&
      (!status || status >= 500 || status === 429) &&
      (config._retryCount || 0) < 2;

    if (shouldRetry && navigator.onLine) {
      config._retryCount = (config._retryCount || 0) + 1;
      const delay = Math.min(1000 * 2 ** config._retryCount + Math.random() * 400, 4500);
      await new Promise((r) => setTimeout(r, delay));
      return api(config);
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!navigator.onLine) return 'You appear to be offline. Please check your internet connection.';
  if (err?.code === 'ECONNABORTED') return 'Request timed out. The server is taking longer than expected.';
  return err?.response?.data?.message || err?.response?.data?.detail || err?.message || fallback;
}
