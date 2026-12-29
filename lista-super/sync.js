// Sincronización. Las listas se cifran aquí con una clave que comparten los equipos;
// el servicio guarda solo el texto cifrado y nunca recibe la clave.
// La clave no se muestra: para vincular un equipo se usa un código temporal.
(function () {
  'use strict';

  // Dirección del servicio, terminada en /api/. null lo apaga: nada sale del equipo.
  // Debe estar también en connect-src de index.html.
  const service = 'https://lista-super-lourcastillo.netlify.app/api/';
  const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const LENGTH = 26;
  const OLD_LENGTH = 20; // Claves que las primeras versiones mostraban en pantalla.
  const PASS_LENGTH = 12;

  const random = length => Array.from(crypto.getRandomValues(new Uint8Array(length)), b => LETTERS[b % 32]).join('');
  const newCode = () => random(LENGTH);
  const wasShown = code => code.length === OLD_LENGTH;

  const isValid = (s, lengths) => lengths.includes(s.length) && [...s].every(c => LETTERS.includes(c));

  // La clave guardada en el equipo, o null.
  const readCode = s => (isValid(s, [LENGTH, OLD_LENGTH]) ? s : null);

  // Un código temporal escrito a mano, con espacios, guiones o minúsculas. null si no lo es.
  function readPass(text) {
    const s = text.toUpperCase().replace(/[^0-9A-Z]/g, '');
    return isValid(s, [PASS_LENGTH]) ? s : null;
  }

  const hash = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));

  async function open(code) {
    const id = Array.from(new Uint8Array(await hash('lista-super id ' + code)), b => b.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', await hash('lista-super key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { id, url: service + 'listas/' + id, key };
  }

  // Dirección y clave de un código temporal. El cálculo es lento a propósito, para que
  // no se pueda adivinar el código a partir de lo que guarda el servicio.
  async function openPass(pass) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('lista-super vinculo'), iterations: 600000 }, base, 512));
    const id = Array.from(bits.slice(0, 32), b => b.toString(16).padStart(2, '0')).join('');
    return { url: service + 'vinculos/' + id, key: await crypto.subtle.importKey('raw', bits.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
  }

  // Rellena con espacios, que JSON ignora, para que el tamaño de la copia no delate cuánto hay.
  const pad = text => text.padEnd(Math.ceil(text.length / 4096) * 4096);

  async function seal(key, value, padded) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(padded ? pad(JSON.stringify(value)) : JSON.stringify(value))));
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

  // Lee lo guardado: { etag, value }, o null si esa clave no tiene nada.
  // El error lleva closed si la copia se borró desde otro equipo.
  async function read(box) {
    const res = await request(box.url);
    if (res.status === 404) return null;
    if (res.status === 410) throw Object.assign(new Error('closed'), { closed: true });
    if (!res.ok) throw new Error('read ' + res.status);
    const { etag, data } = await res.json();
    return { etag, value: await unseal(box.key, data) };
  }

  // true si guardó; false si otro equipo guardó antes.
  // Una copia nueva necesita "from", el id de otra que ya existió. El error lleva denied si falta.
  async function write(box, etag, value, from) {
    // Sin Content-Type JSON para que el navegador no haga una consulta previa.
    const res = await request(box.url, { method: 'POST', body: JSON.stringify({ base: etag, data: await seal(box.key, value, true), from: from || undefined }) });
    if (res.status === 409) return false;
    if (res.status === 403) throw Object.assign(new Error('denied'), { denied: true });
    if (!res.ok) throw new Error('write ' + res.status);
    return true;
  }

  const post = (url, body) => request(url, { method: 'POST', body: JSON.stringify(body || {}) });

  // Borra la copia de internet para todos los equipos.
  async function close(box) {
    const res = await post(box.url, { close: true });
    if (!res.ok) throw new Error('close ' + res.status);
  }

  // Crea un código temporal que entrega esta clave una sola vez.
  async function offer(code) {
    const pass = random(PASS_LENGTH);
    const temp = await openPass(pass);
    const res = await post(temp.url + '/crear', { box: (await open(code)).id, data: await seal(temp.key, code) });
    if (!res.ok) throw new Error('offer ' + res.status);
    return { text: pass.match(/.{4}/g).join('-'), life: (await res.json()).life, cancel: () => post(temp.url + '/anular').catch(() => {}) };
  }

  // Cambia un código temporal por la clave. null si venció, ya se usó o no existe.
  async function claim(pass) {
    const temp = await openPass(pass);
    const res = await post(temp.url + '/usar');
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('claim ' + res.status);
    return readCode(await unseal(temp.key, (await res.json()).data));
  }

  // Archivo para pasar listas sin internet. Va cifrado con un código que se ve en el equipo que lo envía.
  const FILE_MARK = 'lista-super-1\n';

  async function pack(value) {
    const pass = random(PASS_LENGTH);
    return { code: pass.match(/.{4}/g).join('-'), body: FILE_MARK + await seal((await openPass(pass)).key, value, true) };
  }

  const isPack = body => body.startsWith(FILE_MARK);

  // Lo que trae el archivo. Falla si el código no corresponde.
  const unpack = async (body, pass) => unseal((await openPass(pass)).key, body.slice(FILE_MARK.length).trim());

  window.Sync = { pack, isPack, unpack, service, newCode, wasShown, readCode, readPass, open, read, write, close, offer, claim };
})();
