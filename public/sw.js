// Biblessed service worker: the app works offline after the first visit.
// Hashed bundles under _expo/static (incl. each Bible book): cache first, they never change.
// Everything else (page, manifest, icons): network first so updates arrive, cache as offline fallback.
// shortcut: a book is offline only after it was opened once; precache all books if full offline reading is needed.
const CACHE = 'biblessed-v2';
const base = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(base)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// The page sends the URLs it loaded before this worker controlled it; cache the same-origin ones.
self.addEventListener('message', (e) => {
  const urls = (Array.isArray(e.data) ? e.data : []).filter((u) => new URL(u).origin === self.location.origin);
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.add(u).catch(() => {})))));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Only our own GET requests; Supabase and Google go straight to the network.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (!url.pathname.includes('/_expo/static/')) {
    // Every page route is the same SPA shell, so pages share one cache entry.
    const key = e.request.mode === 'navigate' ? base : e.request;
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(key, copy));
          }
          return res;
        })
        .catch(() => caches.match(key))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
    )
  );
});
