// offlineDB.js — Dexie.js wrapper for SakhiSetu offline storage
import Dexie from 'dexie';

// ── Database Definition ──────────────────────────────────────
const db = new Dexie('sakhisetu-offline');

db.version(1).stores({
  pendingVisits: 'clientId',   // primary key: clientId
  authStore:     'key',        // primary key: key (e.g. 'token')
});

// ── Pending Visits ───────────────────────────────────────────

/** Save a visit to the offline queue */
export async function saveVisitOffline(visitData) {
  const record = {
    ...visitData,
    clientId: `visit_${Date.now()}_${Math.random().toString(36).slice(2)}`
  };
  await db.pendingVisits.put(record);
  return record;
}

/** Get all queued visits */
export async function getPendingVisits() {
  return db.pendingVisits.toArray();
}

/** Clear the queue after a successful sync */
export async function clearPendingVisits() {
  await db.pendingVisits.clear();
}

// ── Auth Token (used by Service Worker for background sync) ──

/** Persist token so the SW can read it from IndexedDB during background sync */
export async function saveAuthToken(token) {
  await db.authStore.put({ key: 'token', value: token });
}

/** Remove token on logout */
export async function clearAuthToken() {
  await db.authStore.delete('token');
}

// ── Background Sync Registration ─────────────────────────────

/** Register a Background Sync tag — SW fires it when online */
export async function requestSync() {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.sync.register('visit-sync');
    } catch (err) {
      console.warn('[offlineDB] Background Sync registration failed:', err);
    }
  }
}

