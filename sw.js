// Planownik: praca bez internetu.
// Wszystko najpierw z sieci (zawsze najnowsza wersja), bez sieci z pamięci.
const CACHE = 'planownik-v12';
const SHELL = ['/', '/index.html', '/app1.js', '/app2.js', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/icon-180.png',
  '/v3d/index.json', '/v3d.js'];

self.addEventListener('install', e => {
  // widok 3D: liczba części z v3d/index.json, żeby działał bez internetu od pierwszego uruchomienia
  const add = (c, u) => c.add(new Request(u, {cache: 'reload'})).catch(() => {});
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => add(c, u)))
    .then(() => fetch('/v3d/index.json', {cache: 'reload'}).then(r => r.json()).then(ix => Promise.all(Array.from({length: ix.n}, (_, i) => add(c, '/v3d/part' + i + '.js')))).catch(() => {})))
    .then(() => self.skipWaiting()));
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
