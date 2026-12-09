/* JEG Price Check service worker: works offline, updates on next open */
const VERSION = 'jeg-price-e222fbb2e4';
const SHELL = ["./", "index.html", "manifest.webmanifest", "ui/logo.png", "ui/sora-latin-400-normal.woff2", "ui/sora-latin-600-normal.woff2", "ui/sora-latin-800-normal.woff2", "../assets/icons/icon-192.png", "../assets/icons/apple-touch-icon.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('jeg-price-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // network first for the page itself (fresh prices), cache first for fonts/images
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
