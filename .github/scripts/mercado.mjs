// Resume los precios semanales al consumidor de ODEPA (Ministerio de Agricultura, CC BY)
// en la Región Metropolitana, para la guía de Lista Súper. Uso: node mercado.mjs salida.json
import { writeFileSync } from 'node:fs';

const DATA = 'https://datos.odepa.gob.cl';
const TAIL = 2_500_000; // El archivo del año pesa 60 MB; las últimas semanas están al final.
const KINDS = { 'Feria libre': 'feria', Supermercado: 'super', 'Carnicería': 'carniceria', 'Panadería': 'panaderia' };

const cells = line => [...line.matchAll(/"((?:[^"]|"")*)"/g)].map(m => m[1].replaceAll('""', '"'));
const mean = n => n.reduce((a, b) => a + b, 0) / n.length;

async function readYear(url) {
  const res = await fetch(url, { headers: { range: `bytes=-${TAIL}` }, signal: AbortSignal.timeout(60000) });
  if (res.status !== 206) throw new Error('ODEPA respondió ' + res.status);
  const rows = [];
  // La primera línea llega cortada.
  for (const line of (await res.text()).split(/\r?\n/).slice(1)) {
    const c = cells(line);
    const kind = KINDS[c[8]];
    const price = Number((c[14] || '').replace(',', '.'));
    if (c.length !== 15 || c[5] !== '13' || !kind || !(price > 0)) continue;
    rows.push({ week: c[3], end: c[4], kind, product: c[10].replace(/\u00a0/g, ' '), unit: c[11].replace('$/', ''), price });
  }
  return rows;
}

function summarize(all) {
  const week = all.reduce((m, r) => (r.week > m ? r.week : m), '');
  const rows = all.filter(r => r.week === week);
  // "Limón|Sin especificar|1a amarillo": producto, variedad y calidad. Solo primera calidad.
  const groups = new Map();
  for (const r of rows) {
    const [name, variety, quality] = r.product.split('|');
    if (quality && !/^(Primera|1a)/.test(quality)) continue;
    const key = name + '|' + r.unit;
    if (!groups.has(key)) groups.set(key, new Map());
    const group = groups.get(key);
    const v = `${variety}|${quality}`;
    if (!group.has(v)) group.set(v, {});
    (group.get(v)[r.kind] ??= []).push(r.price);
  }
  const products = [];
  for (const [key, varieties] of groups) {
    // Al menos dos sectores de Santiago por lugar.
    const list = [...varieties.values()].map(p =>
      Object.fromEntries(Object.entries(p).filter(([, n]) => n.length > 1).map(([k, n]) => [k, mean(n)])));
    // Se comparan las mismas variedades en los dos lugares, si las hay.
    const same = list.filter(p => p.feria && p.super);
    const use = same.length ? same : list;
    const p = {};
    for (const kind of Object.values(KINDS)) {
      const n = use.map(x => x[kind]).filter(Boolean);
      if (n.length) p[kind] = Math.round(mean(n));
    }
    const [n, u] = key.split('|');
    if (Object.keys(p).length) products.push({ n, u, p });
  }
  return { from: week, to: rows[0].end, products };
}

const res = await fetch(`${DATA}/api/3/action/package_show?id=precios-consumidor`, { signal: AbortSignal.timeout(30000) });
if (!res.ok) throw new Error('catálogo ' + res.status);
const years = ((await res.json())?.result?.resources ?? [])
  .map(r => ({ url: String(r?.url), year: Number(/precio_consumidor_(\d{4})\.csv$/.exec(String(r?.url))?.[1]) }))
  .filter(r => r.year && r.url.startsWith(DATA + '/'))
  .sort((a, b) => b.year - a.year);

// En enero el archivo nuevo puede estar aún vacío.
for (const { url } of years.slice(0, 2)) {
  const rows = await readYear(url).catch(e => (console.error(url, String(e)), []));
  if (!rows.length) continue;
  const out = summarize(rows);
  if (out.products.length < 30) throw new Error('muy pocos productos: ' + out.products.length);
  writeFileSync(process.argv[2], JSON.stringify(out) + '\n');
  console.log(out.from, out.products.length);
  process.exit(0);
}
throw new Error('sin datos');
