const CACHE_NAME = 'homeflow-v2.0.0';
const ASSETS = [
  './',
  './index.html',
  './404.html',
  './manifest.json',
  './css/variables.css',
  './css/themes.css',
  './css/main.css',
  './css/layout.css',
  './css/components.css',
  './css/responsive.css',
  './vendor/lucide.min.js',
  './vendor/chart.min.js',
  './data/templates.json',
  './data/defaultCategories.json',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        })
      );
    })
  );
});
