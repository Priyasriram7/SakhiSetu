// SakhiSetu Service Worker
// Handles: App Shell caching, Network-first API, Background Sync for offline visits

const CACHE_NAME = 'sakhisetu-v1';
const API_BASE = 'http://localhost:5000';

// Assets to cache on install (app shell)
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
];

// ─── Install ────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

// ─── Activate ───────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ─── Fetch Strategy ─────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // API requests: Network-first, fall through on failure (offline handled in app)
  if (url.origin === new URL(API_BASE).origin) {
    event.respondWith(
      fetch(event.request).catch(() =>
        new Response(JSON.stringify({ offline: true, message: 'You are offline' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        })
      )
    );
    return;
  }

  // Static assets: Cache-first
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // Cache successful GET responses
        if (event.request.method === 'GET' && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match('/index.html')); // fallback to app shell
    })
  );
});

// ─── Background Sync ────────────────────────────────────────
self.addEventListener('sync', (event) => {
  if (event.tag === 'visit-sync') {
    event.waitUntil(syncPendingVisits());
  }
});

async function syncPendingVisits() {
  const db = await openIDB();
  const visits = await getAllFromStore(db, 'pendingVisits');

  if (!visits || visits.length === 0) return;

  try {
    // Get auth token from IndexedDB (stored by the app)
    const authRec = await getFromStore(db, 'authStore', 'token');
    const token = authRec ? authRec.value : null;

    const response = await fetch(`${API_BASE}/api/sakhi/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ visits })
    });

    if (response.ok) {
      const result = await response.json();
      // Clear queue after successful sync
      await clearStore(db, 'pendingVisits');

      // Notify all open tabs
      const clients = await self.clients.matchAll();
      clients.forEach((client) =>
        client.postMessage({
          type: 'SYNC_COMPLETE',
          syncedCount: result.syncedCount
        })
      );
    }
  } catch (err) {
    // Sync failed — will retry on next sync event
    console.error('[SW] Background sync failed:', err);
    throw err; // throwing tells browser to retry the sync
  }
}

// ─── Minimal IndexedDB helpers (SW context, no shared module) ─
function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('sakhisetu-offline', 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('pendingVisits')) {
        db.createObjectStore('pendingVisits', { keyPath: 'clientId' });
      }
      if (!db.objectStoreNames.contains('authStore')) {
        db.createObjectStore('authStore', { keyPath: 'key' });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = () => reject(req.error);
  });
}

function getAllFromStore(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getFromStore(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function clearStore(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
