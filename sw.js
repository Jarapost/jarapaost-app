/* PreU Pulse — Offline-first Service Worker */
const CACHE_NAME = 'preu-pulse-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/themes.css',
  './css/styles.css',
  './js/icons.js',
  './js/storage.js',
  './js/seed.js',
  './js/pdf-reader.js',
  './js/state.js',
  './js/ui.js',
  './js/views-home.js',
  './js/views-courses.js',
  './js/views-quiz.js',
  './js/app.js',
  './icons/icon-192.svg',
  './icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});

