import { getStore } from "@netlify/blobs";

const ORIGIN = "https://lourcastillo.github.io";
const MAX_CHARS = 400_000;
// Marca de una copia borrada. Impide que un equipo desactualizado la vuelva a crear.
const CLOSED = "-";

const reply = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "access-control-allow-origin": ORIGIN, "cache-control": "no-store" },
  });

export default async (req: Request, context: { params: Record<string, string> }) => {
  const id = context.params.id ?? "";
  if (!/^[0-9a-f]{64}$/.test(id)) return reply(400, { error: "id" });
  const store = getStore({ name: "listas", consistency: "strong" });

  if (req.method === "GET") {
    const saved = await store.getWithMetadata(id);
    if (saved?.data === CLOSED) return reply(410, { error: "closed" });
    return saved ? reply(200, { etag: saved.etag, data: saved.data }) : reply(404, { error: "none" });
  }

  const text = await req.text();
  if (text.length > MAX_CHARS) return reply(413, { error: "size" });
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400, { error: "json" });
  }
  // Borra la copia para siempre. Repetirlo no cambia nada.
  if (body?.close === true) {
    if (await store.get(id)) await store.set(id, CLOSED);
    return reply(200, { ok: true });
  }
  const base = body?.base ?? null;
  if (typeof body?.data !== "string" || !/^[A-Za-z0-9+/]+=*$/.test(body.data)) return reply(400, { error: "data" });
  if (base !== null && (typeof base !== "string" || !base)) return reply(400, { error: "base" });

  // Una copia nueva necesita el permiso de otra que ya existió: la que tuvo antes este equipo.
  // Así solo la crean los equipos vinculados alguna vez.
  if (!(await store.getMetadata(id))) {
    const from = String(body.from ?? "");
    if (!/^[0-9a-f]{64}$/.test(from) || !(await store.getMetadata(from))) return reply(403, { error: "permit" });
  }

  // Solo guarda si nadie más escribió desde que este equipo leyó.
  const { modified } = await store.set(id, body.data, base === null ? { onlyIfNew: true } : { onlyIfMatch: base });
  return modified ? reply(200, { ok: true }) : reply(409, { error: "changed" });
};
