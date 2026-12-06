// Service Worker for offline caching - Chánh Tâm
// Cache static assets: CSS, JS, fonts, FontAwesome, images
const CACHE_NAME = 'chanhtam-v2';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/css/tailwind.css',
  '/css/styles.css',
  '/assets/css/be-vietnam-pro.css',
  '/assets/css/fontawesome-all.min.css',
  '/assets/favicon-64.png',
  '/js/config.js',
  '/js/utils.js',
  '/js/auth.js',
  '/js/data.js',
  '/js/main.js',
  '/js/navigation.js',
  '/js/form.js',
  '/js/orders.js',
  '/js/order-detail.js',
  '/js/dashboard.js',
  '/js/prices.js',
  '/js/sheets.js'
];

// Install: cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching static assets');
      return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { credentials: 'same-origin' })));
    }).catch((err) => {
      console.warn('[SW] Some assets failed to cache:', err);
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch: cache-first for static assets, network-first for API calls
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip external requests (Google Sheets, Apps Script)
  if (url.origin !== location.origin) {
    // Network only for external APIs
    event.respondWith(fetch(request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // Cache-first for static assets
  if (STATIC_ASSETS.some(asset => url.pathname.endsWith(asset.replace('/', '')) || url.pathname === asset)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request).then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return response;
        });
      })
    );
    return;
  }

  // For HTML/JS navigation - network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

// Message handling for skipWaiting
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});