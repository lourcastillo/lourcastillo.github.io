// Guarda la app en el equipo para que abra sin señal. Responde con la copia
// guardada y la actualiza en segundo plano para la próxima vez.
const CACHE = 'lista-super-v1';
const FILES = ['./', 'style.css', 'core.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lista-super-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const update = caches.open(CACHE).then(c => fetch(e.request).then(res => {
    if (res.ok) return c.put(key, res.clone()).then(() => res);
    return res;
  }));
  e.waitUntil(update.catch(() => {}));
  e.respondWith(caches.match(key).then(hit => hit || update));
});
