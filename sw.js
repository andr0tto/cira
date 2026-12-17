// Çıra — service worker: uygulamayı cihaza kaydeder, internetsiz açılmasını sağlar.
// Hiçbir veri buradan geçmez; yalnızca uygulamanın kendi dosyaları önbelleğe alınır.
// Yeni sürüm yayımlarken VERSION'ı değiştir (tools/check.mjs bu listeyi denetler).
const VERSION = 'cira-1.3.0';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/main.js',
  './js/nav.js',
  './js/util.js',
  './js/ui.js',
  './js/crypto.js',
  './js/store.js',
  './js/data.js',
  './js/pack.js',
  './js/sync.js',
  './js/qr.js',
  './js/noise.js',
  './js/content.js',
  './js/themes.js',
  './js/platform.js',
  './js/views/common.js',
  './js/views/add.js',
  './js/views/day.js',
  './js/views/exams.js',
  './js/views/today.js',
  './js/views/plan.js',
  './js/views/focus.js',
  './js/views/notebook.js',
  './js/views/library.js',
  './js/views/compass.js',
  './js/views/stats.js',
  './js/views/share.js',
  './js/views/settings.js',
  './vendor/qrcode.mjs',
  './vendor/jsQR.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k.startsWith('cira-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // dış istek yok; olsa da dokunma
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html').then(r => r || fetch(req)));
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    // Listede olmayan kendi dosyalarımızı da (ör. yeni eklenen) sonraki açılış için sakla
    if (res.ok && res.type === 'basic') { const c = await caches.open(VERSION); c.put(req, res.clone()); }
    return res;
  })());
});
