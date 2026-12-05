import api from './api';

let initialized = false;
const CHUNK_RELOAD_KEY = 'atlas_chunk_reload_at';
const IDLE_REFRESH_THRESHOLD_MS = 4 * 60 * 1000;
const CHUNK_ERROR_PATTERN =
  /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

export async function clearAllClientCaches() {
  api.invalidateCache();
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const names = await window.caches.keys();
      await Promise.all(names.map((name) => window.caches.delete(name)));
    }
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

function handleChunkLoadFailure(message = '') {
  if (!CHUNK_ERROR_PATTERN.test(String(message))) return;
  try {
    const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (Date.now() - lastReload < 60_000) return;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // Proceed cleanly even if sessionStorage is unavailable
  }
  clearAllClientCaches().finally(() => {
    window.location.reload();
  });
}

export function initCacheAutomation() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  let hiddenAt = 0;

  // Periodic automatic cleanup of expired in-memory GET responses
  const pruneTimer = window.setInterval(() => {
    api.pruneExpiredCache();
  }, 60_000);
  if (typeof pruneTimer === 'object' && typeof pruneTimer?.unref === 'function') {
    pruneTimer.unref();
  }

  // Wake server + clear stale idle data when user returns to an idle tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now();
      return;
    }
    api.pruneExpiredCache();
    if (hiddenAt > 0 && Date.now() - hiddenAt >= IDLE_REFRESH_THRESHOLD_MS) {
      api.invalidateCache();
      api.wakeBackend();
    }
  });

  // Auto-recover cleanly if a browser tab holds stale chunks after deployment
  window.addEventListener('error', (event) => {
    handleChunkLoadFailure(event?.message || event?.error?.message || '');
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    handleChunkLoadFailure(reason?.message || String(reason || ''));
  });
}
