// Precios publicados por Jumbo. Su openapi.json describe esta API de catálogo y su ai.txt
// permite usarla con atribución. Se consulta solo cuando la persona lo pide.
(function (root) {
  'use strict';

  const SITE = 'https://www.jumbo.cl';
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const isPrice = n => typeof n === 'number' && Number.isFinite(n) && n > 0;

  // Precio comparable: Jumbo informa por kilo, litro, metro, unidad o, con "ml", por 100 ml.
  const UNITS = { kg: 'kilo', lt: 'litro', m: 'metro', un: 'unidad', ml: '100 ml' };

  const skip = p => Boolean(p && (p.isMarketplace || (p.items && p.items[0] && p.items[0].stock === false)));

  function clean(p) {
    const i = p && p.items && p.items[0];
    if (!i || skip(p) || !isPrice(i.price) || !text(i.name, 160)) return null;
    const slug = text(p.slug, 200);
    const of = Object.hasOwn(UNITS, i.ppumMeasurementUnit) && UNITS[i.ppumMeasurementUnit];
    const unit = isPrice(i.ppumPrice) && of ? { price: i.ppumPrice, of } : null;
    return {
      name: text(i.name, 160),
      price: i.price,
      was: isPrice(i.listPrice) && i.listPrice > i.price ? i.listPrice : null,
      unit,
      // A granel, "price" es el de una porción (por ejemplo, medio kilo).
      byKilo: i.measurementUnit === 'kg' && Boolean(unit) && unit.of === 'kilo',
      url: /^[\w-]+$/.test(slug) ? `${SITE}/${slug}/p` : null,
    };
  }

  function read(body) {
    const found = body && body.products;
    if (!Array.isArray(found)) throw new Error('respuesta sin products');
    const products = found.map(clean).filter(Boolean);
    // Si llegan productos pero ninguno se entiende, la API cambió: no es "sin resultados".
    if (found.length && !products.length && !found.every(skip)) throw new Error('forma desconocida');
    return products;
  }

  const recent = new Map();

  async function search(name) {
    const q = name.toLowerCase().replace(/\s+/g, ' ').slice(0, 60);
    if (recent.has(q)) return recent.get(q);
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 12000);
    try {
      const res = await fetch(SITE + '/api/catalog', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullText: q, from: 0, to: 20 }),
      });
      if (!res.ok) throw new Error('estado ' + res.status);
      const products = read(await res.json());
      recent.set(q, products);
      return products;
    } finally {
      clearTimeout(timer);
    }
  }

  const api = { search, read, page: name => `${SITE}/busqueda?ft=${encodeURIComponent(name)}` };
  if (typeof module === 'object') module.exports = api;
  else root.Jumbo = api;
})(this);
