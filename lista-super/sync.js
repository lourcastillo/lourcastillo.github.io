// Sincronización. Las listas se cifran aquí con el código que comparten los equipos;
// el servicio guarda solo el texto cifrado y nunca recibe el código.
(function () {
  'use strict';

  // Dirección del servicio, terminada en /api/. null lo apaga: nada sale del equipo.
  // Debe estar también en connect-src de index.html.
  const service = 'https://lista-super-lourcastillo.netlify.app/api/';
  const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const LENGTH = 20;

  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(LENGTH)), b => LETTERS[b % 32]).join('');
  const showCode = code => code.match(/.{5}/g).join('-');

  // Acepta el código con espacios, guiones o minúsculas. null si no es un código.
  function readCode(text) {
    const s = text.toUpperCase().replace(/[^0-9A-Z]/g, '');
    return s.length === LENGTH && [...s].every(c => LETTERS.includes(c)) ? s : null;
  }

  const hash = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));

  async function open(code) {
    const id = Array.from(new Uint8Array(await hash('lista-super id ' + code)), b => b.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', await hash('lista-super key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { url: service + 'listas/' + id, key };
  }

  async function seal(key, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value))));
    let bin = '';
    for (const b of iv) bin += String.fromCharCode(b);
    for (const b of body) bin += String.fromCharCode(b);
    return btoa(bin);
  }

  async function unseal(key, text) {
    const all = Uint8Array.from(atob(text), c => c.charCodeAt(0));
    const body = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12));
    return JSON.parse(new TextDecoder().decode(body));
  }

  async function request(url, options) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 15000);
    try {
      return await fetch(url, { ...options, cache: 'no-store', signal: stop.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  // Lee lo guardado: { etag, value }, o null si ese código no tiene nada.
  async function read(box) {
    const res = await request(box.url);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('read ' + res.status);
    const { etag, data } = await res.json();
    return { etag, value: await unseal(box.key, data) };
  }

  // true si guardó; false si otro equipo guardó antes.
  async function write(box, etag, value) {
    // Sin Content-Type JSON para que el navegador no haga una consulta previa.
    const res = await request(box.url, { method: 'POST', body: JSON.stringify({ base: etag, data: await seal(box.key, value) }) });
    if (res.status === 409) return false;
    if (!res.ok) throw new Error('write ' + res.status);
    return true;
  }

  window.Sync = { service, newCode, showCode, readCode, open, read, write };
})();
