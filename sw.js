// Service Worker for offline caching - Chánh Tâm
// Cache static assets: CSS, JS, fonts, FontAwesome, images
//
// QUAN TRỌNG:
// - CACHE_NAME đặt 'chanhtam-dev' khi dev; GitHub Actions tự thay thành
//   'chanhtam-<run_number>' lúc deploy (xem .github/workflows/deploy.yml).
//   Nhớ bump thì user mới nhận được bản mới (SW cache-first phục vụ file cũ).
// - GitHub Pages project site chạy dưới subpath /<repo>/ nên mọi path
//   phải tính theo self.registration.scope, KHÔNG dùng path tuyệt đối '/'.
const CACHE_NAME = 'chanhtam-dev';

// File cần cache sẵn (tính từ scope của SW)
const PRECACHE_FILES = [
  'index.html',
  'css/tailwind.css',
  'css/styles.css',
  'assets/css/be-vietnam-pro.css',
  'assets/css/fontawesome-all.min.css',
  'assets/favicon-64.png',
  'js/config.js',
  'js/utils.js',
  'js/auth.js',
  'js/data.js',
  'js/main.js',
  'js/navigation.js',
  'js/form.js',
  'js/orders.js',
  'js/order-detail.js',
  'js/dashboard.js',
  'js/prices.js',
  'js/sheets.js',
];

// Ghép scope + đường dẫn tương đối (scope luôn kết thúc bằng '/')
const scopeUrl = () => new URL(self.registration.scope);
const scopedUrl = (file) => new URL(file, scopeUrl()).href;

// Install: cache static assets — mỗi file cache riêng, lỗi 1 file không hỏng cả lô
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching static assets under', scopeUrl().href);
      return Promise.allSettled(
        PRECACHE_FILES.map((file) => cache.add(new Request(scopedUrl(file), { credentials: 'same-origin' })))
      ).then((results) => {
        const failed = results.filter((r) => r.status === 'rejected');
        if (failed.length) console.warn('[SW] Một số file không cache được:', failed.length);
      });
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch: cache-first cho static assets, network-first cho điều hướng HTML
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Request ngoài origin (Google Sheets, Apps Script JSONP/fetch): đi thẳng mạng,
  // không cache và không chặn khi mạng lỗi
  if (url.origin !== location.origin) return;

  // File tĩnh thuộc danh sách precache (so sánh theo path dưới scope)
  const scopePath = scopeUrl().pathname;
  const pathUnderScope = url.pathname.startsWith(scopePath)
    ? url.pathname.slice(scopePath.length)
    : url.pathname;
  const isPrecache = PRECACHE_FILES.some((f) => pathUnderScope === f);

  if (isPrecache) {
    // Cache-first: dùng cache nếu có, không thì tải và lưu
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

  // Điều hướng HTML (index/404): network-first, cache làm phương án dự phòng
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(() => caches.match(request).then((r) => r || caches.match(scopedUrl('index.html'))))
    );
    return;
  }

  // Còn lại (file không precache): network-first với cache fallback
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
