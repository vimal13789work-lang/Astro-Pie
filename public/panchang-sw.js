/* Surya Panchang — Service Worker for Browser Push Notifications */

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle real Web Push payloads if pushed from a backend push service
self.addEventListener('push', (event) => {
  let payload = {
    title: 'सूर्य पंचांग — दैनिक शुभ मुहूर्त',
    body: 'आज का वैदिक पंचांग, सूर्योदय एवं शुभ मुहूर्त सारांश देखें।',
    tag: 'surya-panchang-daily',
    url: '/#shubh-muhurat',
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
      icon: '/surya-icon.svg',
      badge: '/surya-icon.svg',
      tag: payload.tag,
      renotify: true,
      lang: 'hi',
      data: { url: payload.url || '/#shubh-muhurat' },
    })
  );
});

// Handle notification dispatch commands sent from the app window
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'SHOW_PANCHANG_NOTIFICATION') return;

  const { title, body, tag, url } = data.payload || {};
  if (!title || !body) return;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/surya-icon.svg',
      badge: '/surya-icon.svg',
      tag: tag || 'surya-panchang-daily',
      renotify: true,
      lang: 'hi',
      data: { url: url || '/#shubh-muhurat' },
    })
  );
});

// Focus existing app tab or open app when user clicks notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/#shubh-muhurat';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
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
