// Planownik: praca bez internetu.
// Wszystko najpierw z sieci (zawsze najnowsza wersja), bez sieci z pamięci.
const CACHE = 'planownik-v9';
const SHELL = ['/', '/index.html', '/app1.js', '/app2.js', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // cache:'no-cache' = zawsze pytaj serwer, czy plik się zmienił (GitHub Pages pozwala trzymać pliki 10 minut)
  const same = new URL(req.url).origin === location.origin;
  e.respondWith(fetch(same ? new Request(req, {cache: 'no-cache'}) : req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? '/index.html' : req, copy));
    }
    return res;
  }).catch(() => caches.match(req.mode === 'navigate' ? '/index.html' : req)));
});
