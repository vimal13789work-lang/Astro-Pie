/* Surya Panchang — PWA Offline Asset Caching & Browser Push Notification Service Worker */

const SW_VERSION = 'v3';
const SHELL_CACHE = `surya-panchang-shell-${SW_VERSION}`;
const RUNTIME_CACHE = `surya-panchang-runtime-${SW_VERSION}`;
const FONT_CACHE = `surya-panchang-fonts-${SW_VERSION}`;

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/surya-icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([SHELL_CACHE, RUNTIME_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('surya-panchang-') && !validCaches.has(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Asset & Navigation Offline Caching
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept backend API calls, Vite dev modules, or non-HTTP(S) schemes
  if (!url.protocol.startsWith('http')) return;
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/node_modules/') ||
      url.pathname.startsWith('/@') ||
      /\.(?:ts|tsx|jsx)(?:\?|$)/i.test(url.pathname))
  ) {
    return;
  }

  // 1. Google Fonts: Cache-First for crisp Devanagari offline typography
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Only cache same-origin requests beyond Google Fonts
  if (url.origin !== self.location.origin) return;

  // 2. SPA Navigation requests: Network-First with Offline App Shell Fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(SHELL_CACHE).then((cache) => {
              cache.put('/index.html', copy);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const shellCache = await caches.open(SHELL_CACHE);
          return (
            (await shellCache.match('/index.html')) ||
            (await shellCache.match('/')) ||
            new Response('ऑफ़लाइन स्थिति — कृपया पुनः प्रयास करें।', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        })
    );
    return;
  }

  // 3. Static Images & Icons: Cache-First with background refresh
  if (
    request.destination === 'image' ||
    /\.(?:png|svg|ico|webp|jpg|jpeg|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 4. App Scripts, CSS & Lazy Workspace Chunks: Stale-While-Revalidate
  if (
    request.destination === 'script' ||
    request.destination === 'style' ||
    url.pathname.startsWith('/assets/') ||
    /\.(?:js|mjs|css|json)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || Response.error();
      })
    );
  }
});

// Handle real Web Push payloads if pushed from a backend push service
self.addEventListener('push', (event) => {
  let payload = {
    title: 'सूर्य पंचांग — दैनिक शुभ मुहूर्त',
    body: 'आज का वैदिक पंचांग, सूर्योदय एवं शुभ मुहूर्त सारांश देखें।',
    tag: 'surya-panchang-daily',
    url: '/panchang/muhurat',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      renotify: true,
      lang: 'hi',
      data: { url: payload.url || '/panchang/muhurat' },
    })
  );
});

// Handle notification dispatch & cache inspection commands sent from the app window
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'SHOW_PANCHANG_NOTIFICATION') {
    const { title, body, tag, url } = data.payload || {};
    if (!title || !body) return;

    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: tag || 'surya-panchang-daily',
        renotify: true,
        lang: 'hi',
        data: { url: url || '/panchang/muhurat' },
      })
    );
  }
});

// Focus existing app tab or open app when user clicks notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || '/panchang/muhurat';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.focus();
            if ('navigate' in client && targetUrl) {
              client.navigate(targetUrl).catch(() => {});
            }
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
