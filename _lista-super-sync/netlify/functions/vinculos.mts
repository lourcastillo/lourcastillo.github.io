import { getStore } from "@netlify/blobs";

// Códigos temporales para vincular un equipo: sirven una vez y vencen a los 5 minutos.
// Aquí llega la clave cifrada con el código, nunca el código.
const ORIGIN = "https://lourcastillo.github.io";
const LIFE_MS = 5 * 60_000;
const ID = /^[0-9a-f]{64}$/;

const reply = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "access-control-allow-origin": ORIGIN, "cache-control": "no-store" },
  });

const slot = (time: number) => Math.floor(time / LIFE_MS);

export default async (req: Request, context: { params: Record<string, string> }) => {
  const { id = "", action = "" } = context.params;
  if (!ID.test(id)) return reply(400, { error: "id" });
  const store = getStore({ name: "vinculos", consistency: "strong" });
  const now = Date.now();
  // Cada código se guarda bajo su tramo de 5 minutos: puede estar en este o en el anterior.
  const keys = [`${slot(now)}/${id}`, `${slot(now) - 1}/${id}`];

  if (action === "usar") {
    for (const key of keys) {
      const saved = await store.getWithMetadata(key);
      if (!saved) continue;
      let offer: any = null;
      try { offer = JSON.parse(saved.data); } catch {}
      // Si dos equipos llegan a la vez, solo uno logra marcarlo como usado.
      const { modified } = await store.set(key, "-", { onlyIfMatch: saved.etag! });
      await store.delete(key);
      if (modified && offer && offer.exp > now) return reply(200, { data: offer.data });
    }
    return reply(404, { error: "none" });
  }

  if (action === "anular") {
    for (const key of keys) await store.delete(key);
    return reply(200, { ok: true });
  }

  if (action !== "crear") return reply(404, { error: "action" });
  const text = await req.text();
  let body: any = null;
  try { body = text.length <= 1000 ? JSON.parse(text) : null; } catch {}
  if (typeof body?.data !== "string" || !/^[A-Za-z0-9+/]{1,400}=*$/.test(body.data) || !ID.test(String(body.box)))
    return reply(400, { error: "data" });
  // Solo quien ya sincroniza puede crear códigos.
  const box = await getStore({ name: "listas", consistency: "strong" }).get(body.box);
  if (!box || box === "-") return reply(403, { error: "box" });

  const { blobs } = await store.list();
  for (const { key } of blobs.slice(0, 50)) if (Number(key.split("/")[0]) < slot(now) - 1) await store.delete(key);

  const exp = now + LIFE_MS;
  const { modified } = await store.set(keys[0], JSON.stringify({ data: body.data, exp }), { onlyIfNew: true });
  return modified ? reply(200, { life: LIFE_MS }) : reply(409, { error: "exists" });
};

export const config = {
  path: "/api/vinculos/:id/:action",
  method: ["POST"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 20 },
};
