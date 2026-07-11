/*
  Practice Trainer — service worker
  ----------------------------------
  Minimal cache-first strategy so the app installs as a PWA and keeps
  working offline once it's been opened at least once. Bump CACHE_NAME
  whenever index.html (or anything else in CORE_ASSETS) changes so
  clients pick up the new version instead of serving a stale cache.
*/

const CACHE_NAME = 'practice-trainer-v3';

// Everything needed to load and use the app with no network.
// Paths are relative so this works both at the repo root and under a
// GitHub Pages project subpath (e.g. username.github.io/repo/). All
// icon files live flat at the repo root, right next to index.html,
// so there's no separate subfolder that can get left out of an
// upload.
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './favicon-16.png',
  'https://cdn.jsdelivr.net/npm/vexflow@4.2.2/build/cjs/vexflow.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

// Cache-first for everything we know about; for anything else, try
// the network and fall back to cache (useful if the same asset was
// fetched before under a slightly different URL).
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          // Only cache successful, basic/CORS-ok responses.
          if (!response || response.status !== 200) return response;
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
