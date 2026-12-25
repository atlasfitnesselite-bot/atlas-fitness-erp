import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

// Create a single Axios instance for the entire app.
// All API calls should use this instance instead of raw `axios`.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Client In-Flight Dedup + Short-TTL GET Cache ──────────────────
const responseCache = new Map();
const inFlightGets = new Map();

const REFERENCE_CACHE_PREFIXES = [
  '/api/departments',
  '/api/designations',
  '/api/employment-types',
  '/api/memberships/plans',
  '/api/subscriptions/plans',
  '/api/pt/packages',
  '/api/pt/trainers',
  '/api/settings/company',
  '/api/leave/types',
  '/api/shifts',
  '/api/expenses/categories',
];

const SHORT_CACHE_PREFIXES = [
  '/api/analytics',
  '/api/notifications/unread-count',
  '/api/attendance/analytics',
  '/api/attendance/history',
  '/api/members',
  '/api/billing/invoices',
  '/api/billing/summary',
  '/api/subscriptions',
  '/api/employees',
  '/api/security',
  '/api/expenses',
  '/api/assets',
  '/api/facilities',
  '/api/classes',
  '/api/pt',
  '/api/equipment',
  '/api/cleaning',
];

function getCacheTtl(url = '') {
  if (!url) return 0;
  if (REFERENCE_CACHE_PREFIXES.some((p) => url.startsWith(p))) return 300_000;
  if (
    (url.startsWith('/api/members?') || url.startsWith('/api/employees?')) &&
    url.includes('limit=all')
  ) {
    return 120_000;
  }
  if (SHORT_CACHE_PREFIXES.some((p) => url.startsWith(p))) return 90_000;
  return 0;
}

function getCacheKey(url, config = {}) {
  const paramsKey = config.params ? JSON.stringify(config.params) : '';
  return `${url}::${paramsKey}`;
}

function invalidateMatchingCache(url = '') {
  if (!url) return;
  const match = url.match(/^\/api\/([^/?]+)/);
  const resource = match ? match[1] : '';
  for (const key of responseCache.keys()) {
    if (
      (resource && key.startsWith(`/api/${resource}`)) ||
      key.startsWith('/api/analytics') ||
      key.startsWith('/api/reports') ||
      key.startsWith('/api/security') ||
      (resource === 'pt' && (key.startsWith('/api/employees') || key.startsWith('/api/billing'))) ||
      ((resource === 'subscriptions' || resource === 'billing' || resource === 'memberships') &&
        (key.startsWith('/api/members') || key.startsWith('/api/subscriptions') || key.startsWith('/api/billing'))) ||
      (resource === 'members' && (key.startsWith('/api/subscriptions') || key.startsWith('/api/billing'))) ||
      (resource === 'settings' && (key.startsWith('/api/billing') || key.startsWith('/api/reports')))
    ) {
      responseCache.delete(key);
    }
  }
  for (const key of inFlightGets.keys()) {
    if (
      (resource && key.startsWith(`/api/${resource}`)) ||
      key.startsWith('/api/analytics') ||
      key.startsWith('/api/reports') ||
      ((resource === 'subscriptions' || resource === 'billing' || resource === 'memberships') &&
        (key.startsWith('/api/members') || key.startsWith('/api/subscriptions') || key.startsWith('/api/billing')))
    ) {
      inFlightGets.delete(key);
    }
  }
}

api.invalidateCache = (prefix) => {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) responseCache.delete(key);
  }
};

api.pruneExpiredCache = () => {
  const now = Date.now();
  for (const [key, entry] of responseCache.entries()) {
    if (!entry || entry.expiresAt <= now) {
      responseCache.delete(key);
    }
  }
  while (responseCache.size > 150) {
    const oldestKey = responseCache.keys().next().value;
    if (!oldestKey) break;
    responseCache.delete(oldestKey);
  }
};

const rawGet = api.get.bind(api);

let lastWakeAttemptAt = 0;
api.wakeBackend = () => {
  const now = Date.now();
  if (now - lastWakeAttemptAt < 120_000) return Promise.resolve();
  lastWakeAttemptAt = now;
  return rawGet('/api/health/warmup', { timeout: 10000 }).catch(() => null);
};
api.get = (url, config = {}) => {
  const skipCache =
    config.noCache ||
    config.responseType === 'blob' ||
    config.responseType === 'arraybuffer' ||
    config.headers?.['Cache-Control'] === 'no-cache';

  if (skipCache) {
    return rawGet(url, config);
  }

  const key = getCacheKey(url, config);
  const ttl = getCacheTtl(url);
  if (ttl > 0) {
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return Promise.resolve(cached.response);
    }
  }

  if (inFlightGets.has(key)) {
    return inFlightGets.get(key);
  }

  const reqPromise = rawGet(url, config)
    .then((res) => {
      if (ttl > 0) {
        responseCache.set(key, { response: res, expiresAt: Date.now() + ttl });
      }
      return res;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, reqPromise);
  return reqPromise;
};

// ── Request Interceptor ───────────────────────────────────────────
// Automatically attaches the Bearer token from Zustand auth store
// to every outgoing request. This eliminates the need to manually
// pass `headers: { Authorization: ... }` in every component.
api.interceptors.request.use(
  (config) => {
    if ((config.url || '').includes('/auth/login') && (!config.timeout || config.timeout <= 30000)) {
      config.timeout = 60000;
    }
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const method = (config.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      invalidateMatchingCache(config.url);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor ──────────────────────────────────────────
// Handles 401 responses globally:
//   - Clears the auth store (logs out the user)
//   - Redirects to the login page
// This prevents stale tokens from causing cascading 401 errors.
api.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      invalidateMatchingCache(response.config?.url);
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      const currentPath = window.location.pathname;
      const reqUrl = error.config?.url || '';
      const isPinCheck = reqUrl.includes('/billing/verify-pin') || reqUrl.includes('/billing/change-pin');
      // Don't redirect if already on login page, login request, or revenue PIN check
      if (currentPath !== '/login' && !reqUrl.includes('/auth/login') && !isPinCheck) {
        responseCache.clear();
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
