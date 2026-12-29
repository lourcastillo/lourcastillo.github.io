// Cálculos, validación y formato de copia. Sin pantalla, para poder probarlo con Node.
(function (root) {
  'use strict';

  const PREFIX = 'LISTASUPER1:';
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

  // Devuelve una lista limpia, o null si le falta algo.
  function cleanList(l) {
    if (!l || !isText(l.id) || !isText(l.name) || !isNum(l.budget) || !isNum(l.createdAt) || !Array.isArray(l.items)) return null;
    const items = [];
    for (const i of l.items) {
      if (!i || !isText(i.id) || !isText(i.name) || !isNum(i.quantity) || !i.quantity || !isNum(i.price)) return null;
      items.push({ id: i.id, name: i.name, quantity: i.quantity, price: i.price, checked: i.checked === true });
    }
    return { id: l.id, name: l.name, budget: l.budget, createdAt: l.createdAt, items };
  }

  function encodeList(list) {
    const bytes = new TextEncoder().encode(JSON.stringify(list));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return PREFIX + btoa(bin);
  }

  function decodeList(text) {
    const at = text.indexOf(PREFIX);
    if (at < 0) return null;
    try {
      const bin = atob(text.slice(at + PREFIX.length).replace(/\s+/g, ''));
      return cleanList(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)))));
    } catch (e) {
      return null;
    }
  }

  const api = { parseNumber, checkList, checkItem, summary, cleanList, encodeList, decodeList };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Core = api;
})(this);
