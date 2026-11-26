import axios from 'axios';
import { shouldUseMock } from './mockData';
import { safeRemoveItem } from '../utils/storage';

export function clearLegacyAuthStorage() {
  safeRemoveItem('karary_access_token');
  safeRemoveItem('karary_refresh_token');
  safeRemoveItem('karary_user');
}

// Purge any legacy client-side tokens on startup.
clearLegacyAuthStorage();

export function isAbortError(err) {
  return (
    axios.isCancel(err) ||
    err?.code === 'ERR_CANCELED' ||
    err?.name === 'CanceledError' ||
    err?.name === 'AbortError'
  );
}

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
export const API_BASE_URL = rawBaseUrl
  ? (rawBaseUrl.startsWith('http://') || rawBaseUrl.startsWith('https://')
      ? rawBaseUrl
      : `https://${rawBaseUrl}`).replace(/\/+$/, '')
  : '';

export const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

let onSessionExpiredCb = null;
let onTokenRefreshedCb = null;
let refreshPromise = null;

export function registerAuthCallbacks(opts) {
  onSessionExpiredCb = opts.onSessionExpired ?? null;
  onTokenRefreshedCb = opts.onTokenRefreshed ?? null;
}

export async function performTokenRefresh() {
  if (shouldUseMock()) {
    return true;
  }
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/refresh`,
        {},
        {
          withCredentials: true,
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
        },
      );
      const data = res.data;
      if (data?.success) {
        onTokenRefreshedCb?.(data.user ?? null);
        return true;
      }
    } catch {
      // HttpOnly refresh cookie invalid or expired
    }
    clearLegacyAuthStorage();
    onSessionExpiredCb?.();
    return false;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (isAbortError(error)) {
      return Promise.reject(error);
    }
    const original = error.config;
    const url = original?.url ?? '';
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !url.includes('/api/auth/login') &&
      !url.includes('/api/auth/refresh') &&
      !url.includes('/api/auth/logout')
    ) {
      original._retry = true;
      const refreshed = await performTokenRefresh();
      if (refreshed) {
        return http(original);
      }
    }
    return Promise.reject(error);
  },
);
