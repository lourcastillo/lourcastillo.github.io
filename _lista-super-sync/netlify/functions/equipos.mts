// Copias cifradas de las listas y códigos temporales para vincular equipos.
// Un solo límite de consultas: el plan gratis admite dos por proyecto.
import listas from "../../lib/listas.mts";
import vinculos from "../../lib/vinculos.mts";

export default (req: Request, context: { params: Record<string, string> }) =>
  new URL(req.url).pathname.startsWith("/api/vinculos/") ? vinculos(req, context) : listas(req, context);

export const config = {
  path: ["/api/listas/:id", "/api/vinculos/:id/:action"],
  method: ["GET", "POST"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 180, windowLimit: 120 },
};
