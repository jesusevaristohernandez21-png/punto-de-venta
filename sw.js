// Service worker de la edición estándar. Misma idea que el de La Vaquita (sw.js en la raíz):
// la página siempre fresca si hay red, y lo guardado si no la hay.
const PREFIJO = 'pos-estandar-';
const CACHE = PREFIJO + 'v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // solo se borran las cachés viejas de ESTA app: en el mismo dominio puede vivir otra
      .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const fresca = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  e.respondWith(
    (fresca ? fetch(req.url, {cache: 'no-store', credentials: 'same-origin'}) : fetch(req))
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
