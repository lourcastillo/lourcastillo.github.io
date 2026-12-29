// Precios semanales al consumidor de ODEPA (Ministerio de Agricultura, CC BY) para la
// Región Metropolitana: feria libre, supermercado, carnicería y panadería.
const ORIGIN = "https://lourcastillo.github.io";
const DATA = "https://datos.odepa.gob.cl";
const TAIL = 2_500_000; // El archivo del año pesa 60 MB; las últimas semanas están al final.
const KINDS: Record<string, string> = {
  "Feria libre": "feria", Supermercado: "super", "Carnicería": "carniceria", "Panadería": "panaderia",
};

type Row = { week: string; end: string; kind: string; product: string; unit: string; price: number };

const cells = (line: string) => [...line.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replaceAll('""', '"'));

async function readYear(url: string): Promise<Row[]> {
  const res = await fetch(url, { headers: { range: `bytes=-${TAIL}` }, signal: AbortSignal.timeout(20000) });
  if (res.status !== 206) throw new Error("ODEPA respondió " + res.status);
  const rows: Row[] = [];
  // La primera línea llega cortada.
  for (const line of (await res.text()).split(/\r?\n/).slice(1)) {
    const c = cells(line);
    const kind = KINDS[c[8]];
    const price = Number((c[14] || "").replace(",", "."));
    if (c.length !== 15 || c[5] !== "13" || !kind || !(price > 0)) continue;
    rows.push({ week: c[3], end: c[4], kind, product: c[10].replace(/\u00a0/g, " "), unit: c[11].replace("$/", ""), price });
  }
  return rows;
}

const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;

export function summarize(all: Row[]) {
  const week = all.reduce((m, r) => (r.week > m ? r.week : m), "");
  const rows = all.filter((r) => r.week === week);
  // "Limón|Sin especificar|1a amarillo": producto, variedad y calidad. Solo primera calidad.
  const groups = new Map<string, Map<string, Record<string, number[]>>>();
  for (const r of rows) {
    const [name, variety, quality] = r.product.split("|");
    if (quality && !/^(Primera|1a)/.test(quality)) continue;
    const key = name + "|" + r.unit;
    const group = groups.get(key) ?? groups.set(key, new Map()).get(key)!;
    const v = `${variety}|${quality}`;
    const prices = group.get(v) ?? group.set(v, {}).get(v)!;
    (prices[r.kind] ??= []).push(r.price);
  }
  const products = [];
  for (const [key, varieties] of groups) {
    // Al menos dos sectores de Santiago por lugar.
    const list = [...varieties.values()].map((p) =>
      Object.fromEntries(Object.entries(p).filter(([, n]) => n.length > 1).map(([k, n]) => [k, mean(n)])));
    // Se comparan las mismas variedades en los dos lugares, si las hay.
    const same = list.filter((p) => p.feria && p.super);
    const use = same.length ? same : list;
    const p: Record<string, number> = {};
    for (const kind of Object.values(KINDS)) {
      const n = use.map((x) => x[kind]).filter(Boolean);
      if (n.length) p[kind] = Math.round(mean(n));
    }
    const [name, unit] = key.split("|");
    if (Object.keys(p).length) products.push({ n: name, u: unit, p });
  }
  return { from: week, to: rows[0]?.end, products };
}

export default async (req: Request) => {
  const headers: Record<string, string> = { "access-control-allow-origin": ORIGIN, "cache-control": "no-store" };
  // Con parámetros, cada dirección distinta evitaría la copia guardada en Netlify.
  if (new URL(req.url).search) return Response.json({ error: "query" }, { status: 400, headers });
  try {
    const res = await fetch(`${DATA}/api/3/action/package_show?id=precios-consumidor`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("catálogo " + res.status);
    const years = ((await res.json())?.result?.resources ?? [])
      .map((r: any) => ({ url: String(r?.url), year: Number(/precio_consumidor_(\d{4})\.csv$/.exec(String(r?.url))?.[1]) }))
      .filter((r: any) => r.year && r.url.startsWith(DATA + "/"))
      .sort((a: any, b: any) => b.year - a.year);
    // En enero el archivo nuevo puede estar aún vacío.
    for (const { url } of years.slice(0, 2)) {
      const rows = await readYear(url).catch((e) => (console.error(url, String(e)), []));
      if (!rows.length) continue;
      headers["cache-control"] = "public, max-age=3600";
      headers["netlify-cdn-cache-control"] = "public, durable, s-maxage=43200, stale-while-revalidate=86400";
      return Response.json(summarize(rows), { headers });
    }
    throw new Error("sin datos");
  } catch (e) {
    console.error("odepa", String(e));
    return Response.json({ error: "odepa" }, { status: 502, headers });
  }
};
