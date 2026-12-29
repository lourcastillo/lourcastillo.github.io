// Precios publicados por Jumbo. Su openapi.json describe esta API de catálogo y su
// ai.txt permite usarla con atribución. La app consulta solo cuando la persona lo pide.
const ORIGIN = "https://lourcastillo.github.io";
const SITE = "https://www.jumbo.cl";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isPrice = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

// Precio comparable: Jumbo informa por kilo, litro, metro, unidad o, con "ml", por 100 ml.
const UNITS: Record<string, string> = { kg: "kilo", lt: "litro", m: "metro", un: "unidad", ml: "100 ml" };

function clean(p: any) {
  const i = p?.items?.[0];
  if (!i || p.isMarketplace || i.stock === false || !isPrice(i.price) || !text(i.name, 160)) return null;
  const slug = text(p.slug, 200);
  const unit = isPrice(i.ppumPrice) && UNITS[i.ppumMeasurementUnit]
    ? { price: i.ppumPrice, of: UNITS[i.ppumMeasurementUnit] } : null;
  return {
    name: text(i.name, 160),
    brand: text(p.brand, 60),
    price: i.price,
    was: isPrice(i.listPrice) && i.listPrice > i.price ? i.listPrice : null,
    unit,
    // A granel, "price" es el de una porción (por ejemplo, medio kilo).
    byKilo: i.measurementUnit === "kg" && unit?.of === "kilo",
    url: /^[\w-]+$/.test(slug) ? `${SITE}/${slug}/p` : null,
  };
}

export default async (req: Request) => {
  const q = text(new URL(req.url).searchParams.get("q"), 60).toLowerCase().replace(/\s+/g, " ");
  const headers: Record<string, string> = { "access-control-allow-origin": ORIGIN, "cache-control": "no-store" };
  if (q.length < 2) return Response.json({ error: "q" }, { status: 400, headers });
  try {
    const res = await fetch(`${SITE}/api/catalog`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "user-agent": "ListaSuper/1.0" },
      body: JSON.stringify({ fullText: q, from: 0, to: 20 }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error("estado " + res.status);
    const found = (await res.json())?.products;
    if (!Array.isArray(found)) throw new Error("respuesta sin products");
    const products = found.map(clean).filter(Boolean).slice(0, 12);
    // Si llegan productos pero ninguno se entiende, la API cambió: no es "sin resultados".
    if (found.length && !products.length && !found.every((p: any) => p?.isMarketplace || p?.items?.[0]?.stock === false))
      throw new Error("forma desconocida");
    // Una hora de copia en Netlify: menos consultas a Jumbo.
    headers["cache-control"] = "public, max-age=600";
    headers["netlify-cdn-cache-control"] = "public, s-maxage=3600";
    headers["netlify-vary"] = "query=q";
    return Response.json({ q, at: Date.now(), url: `${SITE}/busqueda?ft=${encodeURIComponent(q)}`, products }, { headers });
  } catch (e) {
    console.error("jumbo", String(e));
    return Response.json({ error: "jumbo" }, { status: 502, headers });
  }
};

export const config = {
  path: "/api/precios",
  method: ["GET"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 40 },
};
