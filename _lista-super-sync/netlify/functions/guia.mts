// Precios para la guía: ODEPA y Jumbo. Comparten un límite de consultas.
import mercado from "../../lib/mercado.mts";
import precios from "../../lib/precios.mts";

export default (req: Request) => (new URL(req.url).pathname.startsWith("/api/mercado") ? mercado(req) : precios(req));

export const config = {
  path: ["/api/mercado", "/api/precios"],
  method: ["GET"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 180, windowLimit: 30 },
};
