/* Studio Task Hub — Service Worker
   Strategi "network first": selalu ambil versi terbaru kalau online,
   pakai salinan tersimpan kalau sedang offline. */
const CACHE = 'studio-task-hub-v96';
const CORE = [
  './', './index.html', './styles.css?v=95', './kanvas.css?v=95', './config.js?v=95', './i18n.js?v=95', './libur.js?v=95', './app.js?v=95', './brief.js?v=95', './workflow2.js?v=95', './stats.js?v=95', './bulk.js?v=95', './cozy.css?v=95', './remix-engine.js?v=95', './luxia-data.js?v=95', './luxia-web.js?v=95', './cozy.js?v=95', './manifest.webmanifest',
  './icons/icon-192.png?v=22', './icons/icon-512.png?v=22',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Google Sheets & font dibiarkan langsung
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});

// Ketuk notifikasi pengingat → buka / fokus aplikasi
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.includes(self.registration.scope));
      if (open) { open.postMessage({ type: 'notif-open', data }); return open.focus(); }
      return self.clients.openWindow('./index.html' + (data.card ? '#card=' + encodeURIComponent(data.card) : ''));
    })
  );
});
