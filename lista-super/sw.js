// Guarda la app en el equipo para que abra sin señal. Con conexión usa siempre
// lo publicado; si la red falla o tarda, usa la copia guardada.
const CACHE = 'lista-super-v14';
const FILES = ['./', 'style.css', 'theme.js', 'core.js', 'guia.js', 'jumbo.js', 'sync.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const WAIT_MS = 2500;

self.addEventListener('install', e => {
  // "reload" evita guardar una copia vieja: GitHub Pages deja usar cada archivo 10 minutos.
  const fresh = FILES.map(f => new Request(f, { cache: 'reload' }));
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith('lista-super-') && k !== CACHE);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    // v1 y v2 abrían la copia guardada antes que la publicada: se recarga lo que quedó abierto.
    if (old.includes('lista-super-v1') || old.includes('lista-super-v2')) {
      const pages = await self.clients.matchAll({ type: 'window' });
      // Sin esperar: la recarga necesita que esta activación termine.
      pages.forEach(p => p.navigate(p.url).catch(() => {}));
    }
  })());
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const network = fetch(e.request.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return network;
    const late = new Promise(done => setTimeout(done, WAIT_MS, saved));
    return Promise.race([network.catch(() => saved), late]);
  })());
});
