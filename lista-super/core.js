// Cálculos, validación y combinación de equipos. Sin pantalla, para poder probarlo con Node.
(function (root) {
  'use strict';

  const round = n => Math.round(n * 1e6) / 1e6;

  // En Chile la coma es decimal. En montos, "1.500" son mil quinientos;
  // en cantidades, "1.500" es uno y medio (por ejemplo, kilos).
  function parseNumber(text, isMoney) {
    let s = String(text).trim().replace(/^\$\s*/, '');
    if (isMoney && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) && n <= 1e12 ? n : null;
  }

  function checkList(name, budget) {
    const n = name.trim();
    const b = parseNumber(budget, true);
    if (!n) return { field: 'name', error: 'El nombre no puede estar vacío' };
    if (b === null) return { field: 'budget', error: 'El presupuesto debe ser un número mayor o igual a cero' };
    return { value: { name: n, budget: b } };
  }

  function checkItem(name, quantity, price) {
    const n = name.trim();
    const q = parseNumber(quantity, false);
    const p = price.trim() ? parseNumber(price, true) : 0;
    if (!n) return { field: 'name', error: 'El nombre no puede estar vacío' };
    if (!q) return { field: 'quantity', error: 'La cantidad debe ser un número mayor que cero' };
    if (p === null) return { field: 'price', error: 'El precio unitario debe ser un número mayor o igual a cero' };
    return { value: { name: n, quantity: q, price: p } };
  }

  function summary(list) {
    const sum = items => round(items.reduce((t, i) => t + i.quantity * i.price, 0));
    const planned = sum(list.items);
    const spent = sum(list.items.filter(i => i.checked));
    const remaining = round(list.budget - spent);
    return { planned, spent, remaining, over: remaining < 0, plannedExceeds: planned > list.budget };
  }

  const isNum = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
  const isText = s => typeof s === 'string' && s.trim() !== '';

  // Marcas de lo eliminado: { id: hora }. Evitan que otro equipo lo haga reaparecer.
  function cleanGone(g) {
    const out = {};
    if (g && typeof g === 'object') for (const k of Object.keys(g).sort()) if (isNum(g[k])) out[k] = g[k];
    return out;
  }

  // Devuelve una lista limpia, o null si le falta algo.
  // t: hora del último cambio. c: hora de creación del artículo, que define su orden.
  function cleanList(l) {
    if (!l || !isText(l.id) || !isText(l.name) || !isNum(l.budget) || !isNum(l.createdAt) || !Array.isArray(l.items)) return null;
    const items = [];
    for (const i of l.items) {
      if (!i || !isText(i.id) || !isText(i.name) || !isNum(i.quantity) || !i.quantity || !isNum(i.price)) return null;
      const c = isNum(i.c) ? i.c : l.createdAt + items.length;
      items.push({ id: i.id, name: i.name, quantity: i.quantity, price: i.price, checked: i.checked === true, c, t: isNum(i.t) ? i.t : c });
    }
    return { id: l.id, name: l.name, budget: l.budget, createdAt: l.createdAt, t: isNum(l.t) ? l.t : l.createdAt, items, gone: cleanGone(l.gone) };
  }

  function cleanState(s) {
    const lists = s && Array.isArray(s.lists) ? s.lists.map(cleanList).filter(Boolean) : [];
    return { lists, gone: cleanGone(s && s.gone) };
  }

  // ---------- Combinar dos equipos: por cada dato gana el cambio más reciente ----------

  const KEEP_GONE = 180 * 864e5;
  const byId = (x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);

  function newest(x, y) {
    if (!x || !y) return x || y;
    if (x.t !== y.t) return x.t > y.t ? x : y;
    // Misma hora: los dos equipos deben elegir lo mismo.
    const key = ({ items, gone, ...rest }) => JSON.stringify(rest);
    return key(x) >= key(y) ? x : y;
  }

  function mergeGone(a, b, now) {
    const out = {};
    for (const k of Object.keys({ ...a, ...b }).sort()) {
      const t = Math.max(a[k] || 0, b[k] || 0);
      if (t > now - KEEP_GONE) out[k] = t;
    }
    return out;
  }

  function pair(xs, ys, fn) {
    const other = new Map(ys.map(y => [y.id, y]));
    const mine = new Set(xs.map(x => x.id));
    return xs.map(x => fn(x, other.get(x.id))).concat(ys.filter(y => !mine.has(y.id)).map(y => fn(y)));
  }

  function mergeList(a, b, now) {
    if (!b) b = { items: [], gone: {} };
    const gone = mergeGone(a.gone, b.gone, now);
    const { items, ...top } = b.id ? newest(a, b) : a;
    return {
      ...top,
      items: pair(a.items, b.items, newest)
        .filter(i => !(gone[i.id] >= i.t))
        .sort((x, y) => x.c - y.c || byId(x, y))
        .map(i => ({ ...i })),
      gone,
    };
  }

  function merge(a, b, now) {
    const gone = mergeGone(a.gone, b.gone, now);
    const alive = l => !(gone[l.id] >= Math.max(l.t, ...l.items.map(i => i.t)));
    return { lists: pair(a.lists, b.lists, (x, y) => mergeList(x, y, now)).filter(alive).sort(byId), gone };
  }

  const api = { parseNumber, checkList, checkItem, summary, cleanState, merge };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Core = api;
})(this);
