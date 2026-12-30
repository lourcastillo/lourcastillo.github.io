(function () {
  'use strict';

  const KEY = 'lista-super-v1';
  const GONE_KEY = 'lista-super-gone';
  const CODE_KEY = 'lista-super-code';
  const NEXT_KEY = 'lista-super-code-next'; // Clave nueva mientras se cambia la actual.
  const CLOSED_KEY = 'lista-super-cerrada'; // true si otro equipo cerró la sincronización; 'denied' si falta permiso.
  const PERMIT_KEY = 'lista-super-permiso'; // Id de la última copia usada: permite crear otra. No abre las listas.
  const $home = document.getElementById('home');
  const $detail = document.getElementById('detail');
  const $dialog = document.getElementById('dialog');
  const $toast = document.getElementById('toast');

  const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
  const number = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 3 });
  const date = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
  const plain = n => String(n).replace('.', ',');
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  // Hora de un cambio, siempre posterior a la anterior de ese dato.
  const stamp = previous => Math.max(Date.now(), (previous || 0) + 1);

  const stored = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  const load = () => Core.cleanState({ lists: stored(KEY), gone: stored(GONE_KEY) });
  let { lists, gone } = load();

  function store() {
    try {
      localStorage.setItem(KEY, JSON.stringify(lists));
      localStorage.setItem(GONE_KEY, JSON.stringify(gone));
    } catch (e) {
      toast('No se pudo guardar en este equipo');
    }
    render();
  }

  // Guarda un cambio hecho en este equipo y lo envía a los demás.
  function save() {
    said = null;
    store();
    syncSoon(1500);
  }

  // Crea elementos con textContent: lo que escribe la persona nunca se interpreta como HTML.
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'on') for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
      else if (k in node && k !== 'list') node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...children.filter(c => c !== null && c !== undefined));
    return node;
  }

  // replaceChildren escribiría "null" en pantalla; aquí se omite lo que no hay que mostrar.
  const show = (node, ...children) => node.replaceChildren(...children.filter(Boolean));

  const button = (label, className, click, text) =>
    el('button', { type: 'button', className, 'aria-label': label, on: { click } }, text === undefined ? label : text);

  // ---------- Pantallas ----------

  const currentId = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const go = id => { location.hash = id ? '/' + encodeURIComponent(id) : '/'; };

  function render() {
    const open = lists.find(l => l.id === currentId());
    document.body.classList.toggle('has-open', Boolean(open));
    // La guía es una sola: va con la lista abierta o, si no hay, en la portada.
    renderHome(open);
    renderDetail(open);
    renderGuide(open);
  }

  const portfolioLink = () => el('a', { className: 'portfolio', href: '/portafolio/#projects' }, '← Volver al Portfolio');

  function themePicker() {
    const box = el('div', { className: 'theme', role: 'group', 'aria-label': 'Tema' });
    const choices = [['auto', 'Tema automático, igual que el equipo', 'Auto'], ['light', 'Tema claro', 'Claro'], ['dark', 'Tema oscuro', 'Oscuro']];
    const mark = theme => [...box.children].forEach((b, n) => b.setAttribute('aria-pressed', String(choices[n][0] === theme)));
    box.append(...choices.map(([theme, label, text]) => {
      const b = button(label, '', () => {
        if (!Theme.set(theme)) toast('No se pudo guardar en este equipo');
        mark(theme);
      }, text);
      b.title = label;
      return b;
    }));
    mark(Theme.get());
    return box;
  }

  function renderHome(open) {
    const sorted = [...lists].sort((a, b) => b.createdAt - a.createdAt);
    show($home,
      el('div', { className: 'top' }, portfolioLink(), themePicker()),
      el('header', { className: 'bar' },
        el('h1', { id: 'home-title' }, 'Listas de la compra'),
        button('Crear lista', 'add', newList, '+')),
      awning(),
      offlineNote(),
      open ? null : $guide,
      installHint(),
      sorted.length
        ? el('ul', { className: 'cards' }, ...sorted.map(l => listCard(l, open)))
        : el('p', { className: 'empty' }, 'Aún no hay listas. Toca + para crear una.'),
      el('footer', {}, ...syncPanel(), button('Pasar listas con un archivo', 'link', chooseFile), button('Privacidad', 'link', showPrivacy), credits()));
  }

  const credits = () => el('p', { className: 'credits' },
    `© ${2026} `,
    el('a', { href: 'https://www.psep.cl/', target: '_blank', rel: 'noopener noreferrer' }, 'psep.cl'),
    '. Créditos por el desarrollo.',
    el('br', {}),
    'Diseño © 2026 Lourdes Castillo.');

  const offlineNote = () => (navigator.onLine === false
    ? el('p', { className: 'offline', role: 'status' }, 'Sin conexión. Puedes seguir usando tus listas: ' +
      (code && API ? 'los cambios se guardan aquí y se envían solos cuando vuelva internet.' : 'los cambios se guardan en este equipo.'))
    : null);

  function listCard(l, open) {
    const s = Core.summary(l);
    return el('li', { className: 'card' + (l === open ? ' active' : '') },
      el('a', { href: '#/' + encodeURIComponent(l.id), 'aria-label': 'Abrir ' + l.name },
        el('strong', {}, l.name),
        l.items.length ? el('span', { className: 'peek', 'aria-hidden': 'true' }, ...l.items.slice(0, 7).map(i => el('i', {}, Guia.info(i.name).emoji))) : null,
        el('span', { className: s.over ? 'over' : '' }, `${s.over ? 'Excedido' : 'Restante'}: ${money.format(Math.abs(s.remaining))}`),
        el('small', {}, `Presupuesto: ${money.format(l.budget)}`),
        el('small', {}, `Creado en ${date.format(l.createdAt)}`)),
      button('Eliminar ' + l.name, 'remove', () => deleteList(l), '×'));
  }

  function installHint() {
    const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    const isApple = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (installed || !isApple) return null;
    return el('p', { className: 'hint' },
      'Para usarla como app, toca Compartir y luego “Agregar a inicio”. Hazlo antes de crear tus listas: el ícono guarda las suyas aparte de Safari.');
  }

  function renderDetail(l) {
    if (!l) {
      show($detail,el('p', { className: 'empty' }, lists.length ? 'Elige una lista.' : ''));
      return;
    }
    const s = Core.summary(l);
    const row = (name, value, cls) => el('div', { className: cls || '' }, el('dt', {}, name), el('dd', {}, value));
    show($detail,
      portfolioLink(),
      el('header', { className: 'bar' },
        button('Volver a las listas', 'back', () => go(''), '‹'),
        el('h2', {},
          button('Renombrar lista: ' + l.name, 'title', () => renameList(l), l.name)),
        button('Añadir artículo', 'add', () => editItem(l), '+')),
      el('p', { className: 'created' }, `Creado en ${date.format(l.createdAt)}`),
      el('div', { className: 'stand', 'aria-hidden': 'true' }, awning(), shelf(l)),
      offlineNote(),
      $guide,
      el('div', { className: 'summary' },
        el('dl', {},
          row('Presupuesto', money.format(l.budget)),
          row('Total previsto', money.format(s.planned)),
          row('Gastado', money.format(s.spent)),
          row(s.over ? 'Excedido' : 'Restante', money.format(Math.abs(s.remaining)), 'big' + (s.over ? ' over' : ''))),
        s.plannedExceeds ? el('p', { className: 'over' }, 'El total previsto supera el presupuesto') : null,
        button('Editar presupuesto', 'link', () => editBudget(l))),
      l.items.length
        ? el('ul', { className: 'items' }, ...l.items.map(i => itemRow(l, i)))
        : el('p', { className: 'empty' }, 'No has agregado ítems a la lista aún'));
  }

  const awning = () => el('div', { className: 'awning', 'aria-hidden': 'true' });

  // Lo que falta por comprar, en el estante. Lo comprado va al carrito.
  function shelf(l) {
    const left = l.items.filter(i => !i.checked);
    return el('div', { className: 'shelf' },
      ...left.slice(0, 14).map(i => el('span', { 'data-id': i.id }, Guia.info(i.name).emoji)),
      left.length > 14 ? el('small', {}, `+${left.length - 14}`) : null,
      left.length ? null : el('small', {}, l.items.length ? 'Estante vacío: ya tienes todo' : 'Aquí aparecerán tus productos'));
  }

  function itemRow(l, i) {
    const check = el('input', {
      type: 'checkbox', checked: i.checked,
      'aria-label': i.checked ? `Desmarcar ${i.name} como comprado` : `Marcar ${i.name} como comprado`,
      on: {
        change: () => {
          const from = place(i.id);
          i.checked = check.checked;
          i.t = stamp(i.t);
          save();
          fly(i, from);
          reactToCheck(l, i);
        },
      },
    });
    return el('li', { className: i.checked ? 'done' : '' },
      el('label', { className: 'check' }, check),
      el('span', { className: 'emoji', 'aria-hidden': 'true' }, Guia.info(i.name).emoji),
      el('button', { type: 'button', className: 'item', 'aria-label': 'Editar ' + i.name, on: { click: () => editItem(l, i) } },
        el('span', {}, i.name),
        el('small', {}, i.price ? `${number.format(i.quantity)} × ${money.format(i.price)}` : `${number.format(i.quantity)} × sin precio`)),
      button(`Ver precios de ${i.name}` + (i.price ? `. Total ${money.format(i.quantity * i.price)}` : ''), 'tag', () => showPrices(l, i),
        i.price ? money.format(i.quantity * i.price) : 'Precios'),
      button('Eliminar ' + i.name, 'remove', () => deleteItem(l, i), '×'));
  }

  // ---------- Paltita, la guía ----------

  const API = Sync.service; // null: sin servicio no hay sincronización.
  // Resumen semanal de ODEPA que prepara .github/workflows/precios.yml.
  const MARKET_URL = 'https://raw.githubusercontent.com/lourcastillo/lourcastillo.github.io/precios/mercado.json';
  const MARKET_KEY = 'lista-super-mercado';
  const $guide = document.getElementById('guide');
  const $ask = document.getElementById('guide-ask');
  const $cart = document.getElementById('cart');
  const PLACES = { feria: 'la feria', super: 'el súper', carniceria: 'la carnicería', panaderia: 'la panadería' };
  const PLACE_TITLES = { feria: 'Feria libre', super: 'Supermercado', carniceria: 'Carnicería', panaderia: 'Panadería' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  let market = null; // Precios de ODEPA de la última semana.
  let said = null; // Lo último que comentó sobre un cambio; si no hay, describe la lista.

  async function loadMarket() {
    const saved = stored(MARKET_KEY);
    market = saved && Guia.cleanMarket(saved.data);
    if (market) render();
    if (market && Date.now() - saved.at < 12 * 3600e3 && saved.at <= Date.now()) return;
    try {
      const res = await fetch(MARKET_URL, { credentials: 'omit' });
      const data = res.ok && Guia.cleanMarket(await res.json());
      if (!data) return;
      market = data;
      localStorage.setItem(MARKET_KEY, JSON.stringify({ at: Date.now(), data }));
      render();
    } catch (e) { /* Sin conexión se usan los últimos precios guardados. */ }
  }

  const priceOf = (name) => (market ? Guia.market(name, market.products) : null);
  const week = () => {
    const day = s => new Date(s + 'T12:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long' });
    return `semana del ${day(market.from)} al ${day(market.to)}`;
  };

  // Lo que comenta al mirar la pantalla, si no acaba de pasar nada.
  function look(l) {
    if (!l) return { mood: 'happy', text: lists.length
      ? 'Hola, soy Paltita. Abre una lista y la reviso contigo.'
      : 'Hola, soy Paltita, tu guía de súper. Crea una lista y te ayudo a comprar mejor.' };
    if (!l.items.length) return { mood: 'happy', text: 'El estante está vacío. ¿Qué falta en casa?' };
    const s = Core.summary(l);
    const left = l.items.filter(i => !i.checked);
    if (s.over) return { mood: 'worried', text: `Te pasaste por ${money.format(-s.remaining)}. ¿Algo puede esperar?` };
    if (!left.length) return { mood: 'party', text: `¡Todo al carrito! Gastaste ${money.format(s.spent)}.` };
    if (s.plannedExceeds) return { mood: 'worried', text: `Con todo lo anotado te pasarías por ${money.format(s.planned - l.budget)}. Veamos dónde ahorrar.` };
    const feria = market ? Guia.plan(left, market.products).feria : [];
    if (feria.length) {
      const names = feria.slice(0, 2).map(x => x.item.name).join(' y ');
      return { mood: 'happy', text: feria.length < 3
        ? `En la feria suele salir más barato: ${names}.`
        : `${plural(feria.length, 'producto sale', 'productos salen')} mejor en la feria, como ${names}.` };
    }
    return { mood: 'happy', text: `Voy mirando tu lista. ${left.length === 1 ? 'Falta' : 'Faltan'} ${plural(left.length, 'producto', 'productos')}.` };
  }

  function renderGuide(l) {
    const { mood, text } = said || look(l);
    $guide.className = mood;
    const $text = document.getElementById('guide-text');
    if ($text.textContent !== text) $text.textContent = text;
    $ask.textContent = l && l.items.length ? '¿Dónde conviene?' : 'Consejos para ahorrar';
    $cart.hidden = !l;
    $cart.querySelector('b').textContent = l ? l.items.filter(i => i.checked).length : '';
  }

  function say(text, mood) {
    said = { text, mood: mood || 'happy' };
    renderGuide(lists.find(l => l.id === currentId()));
    if (!calm.matches) $guide.querySelector('svg').animate(
      [{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'none' }], { duration: 420 });
  }

  function reactToAdd(l, i) {
    const m = priceOf(i.name);
    const s = Core.summary(l);
    const node = place(i.id, true);
    if (node && !calm.matches) node.animate([{ transform: 'translateY(-50px) scale(1.5)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
    if (node) lookAt(node.getBoundingClientRect());
    if (s.plannedExceeds) return say(`Con ${i.name} te pasarías por ${money.format(s.planned - l.budget)}.`, 'worried');
    if (m && m.best) {
      const top = m.places[m.places.length - 1];
      return say(`${m.name}: ${money.format(m.places[0].price)} en ${PLACES[m.best]} y ${money.format(top.price)} en ${PLACES[top.place]}, por ${m.unit}.`);
    }
    say(`${i.name}, anotado. ${Guia.info(i.name).tip}`);
  }

  function reactToCheck(l, i) {
    const s = Core.summary(l);
    if (!i.checked) return say(`${i.name} vuelve al estante.`);
    said = null;
    const now = look(l);
    const left = l.items.filter(x => !x.checked).length;
    if (s.over || !left) return say(now.text, now.mood);
    say(`¡${i.name} al carrito! ${left === 1 ? 'Falta' : 'Faltan'} ${plural(left, 'producto', 'productos')} y te ${s.remaining === 1 ? 'queda' : 'quedan'} ${money.format(s.remaining)}.`);
  }

  // El artículo en el estante, o su dibujo en la fila si ya está comprado.
  function place(id, asNode) {
    const node = [...$detail.querySelectorAll('.shelf [data-id]')].find(n => n.dataset.id === id);
    return asNode ? node : node && node.getBoundingClientRect();
  }

  // El artículo vuela entre el estante y el carrito.
  function fly(i, from) {
    const cart = $cart.getBoundingClientRect();
    lookAt(cart);
    const start = i.checked ? from : cart;
    const end = i.checked ? cart : place(i.id);
    if (calm.matches || !start || !end) return;
    const node = el('span', { className: 'fly', 'aria-hidden': 'true' }, Guia.info(i.name).emoji);
    document.body.append(node);
    const x = end.left - start.left;
    const y = end.top - start.top;
    node.style.left = start.left + 'px';
    node.style.top = start.top + 'px';
    node.animate([
      { transform: 'none' },
      { transform: `translate(${x / 2}px, ${Math.min(0, y) - 50}px) scale(1.5) rotate(20deg)`, offset: .5 },
      { transform: `translate(${x}px, ${y}px) scale(.6)` },
    ], { duration: 620, easing: 'ease-in-out' }).finished.catch(() => {}).then(() => node.remove());
  }

  // Los ojos siguen lo que se toca.
  function lookAt(to) {
    const face = document.getElementById('guide-face').getBoundingClientRect();
    if (!face.width) return;
    const x = to.left + (to.width || 0) / 2 - (face.left + face.width / 2);
    const y = to.top + (to.height || 0) / 2 - (face.top + face.height * .4);
    const far = Math.hypot(x, y) || 1;
    const k = Math.min(1, far / 60) * 3.6 / far;
    $guide.querySelector('.g-pupils').style.transform = `translate(${x * k}px, ${y * k}px)`;
  }
  const lookAtPointer = e => lookAt({ left: e.clientX, top: e.clientY });
  addEventListener('pointermove', lookAtPointer, { passive: true });
  addEventListener('pointerdown', lookAtPointer, { passive: true });
  document.addEventListener('focusin', e => { if (!$guide.contains(e.target)) lookAt(e.target.getBoundingClientRect()); });

  const outside = (text, href) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

  // Ventana de lectura, sin formulario.
  function openSheet(title, ...children) {
    const close = button('Cerrar', 'primary', () => $dialog.close());
    $dialog.setAttribute('aria-labelledby', 'dialog-title');
    show($dialog, el('h2', { id: 'dialog-title', tabIndex: -1 }, title), ...children, el('div', { className: 'actions' }, close));
    if (!$dialog.open) $dialog.showModal();
    $dialog.scrollTop = 0;
    document.getElementById('dialog-title').focus();
  }

  const source = () => el('p', { className: 'note' },
    'Promedios de la Región Metropolitana, ' + week() + '. Fuente: ', outside('ODEPA', 'https://datos.odepa.gob.cl/dataset/precios-consumidor'), ', Ministerio de Agricultura (CC BY). En cada local pueden variar.');

  const otherChains = () => el('p', { className: 'note' },
    'Para comparar Lider, Jumbo, Santa Isabel, Unimarc, Tottus, aCuenta y Alvi por comuna, usa el ',
    outside('cotizador del SERNAC', 'https://www.sernac.cl/app/cotizador-alimentos/'), '. Puede no cubrir todos los productos o comunas.');

  const advice = () => el('ul', { className: 'advice' },
    ...['Compara por kilo, litro o unidad, no por envase.',
      'Compra fruta y verdura de temporada. La feria suele bajar los precios al cierre.',
      'Come antes de ir y sigue la lista: evitas las compras por antojo.',
      'Mira arriba y abajo en la góndola: lo más caro suele ir a la altura de los ojos.',
      'Un “2 x” conviene solo si vas a usar los dos.'].map(t => el('li', {}, t)));

  function askGuide() {
    const l = lists.find(x => x.id === currentId());
    if (!l || !l.items.length) {
      return openSheet('Consejos para ahorrar', advice(), otherChains());
    }
    const left = l.items.filter(i => !i.checked);
    const items = left.length ? left : l.items;
    if (!market) {
      return openSheet('¿Dónde me conviene comprar?',
        el('p', {}, 'Ahora no tengo los precios de la semana. Se cargan cuando hay conexión.'), advice(), otherChains());
    }
    const p = Guia.plan(items, market.products);
    const line = ({ item, m }) => el('li', {},
      el('button', { type: 'button', className: 'pick', on: { click: () => showPrices(l, item) } },
        el('span', {}, `${Guia.info(item.name).emoji} ${item.name}`),
        el('small', {}, m
          ? m.places.map(x => `${PLACE_TITLES[x.place]} ${money.format(x.price)}`).join(' · ') + ` por ${m.unit}`
          : 'Buscar precios en Jumbo')),
      m && m.best ? el('b', { className: 'less' }, `−${m.less} %`) : null);
    const group = (title, rows) => (rows.length ? el('section', { className: 'group' }, el('h3', {}, title), el('ul', {}, ...rows.map(line))) : null);
    openSheet('¿Dónde me conviene comprar?',
      group('🧺 Feria libre', p.feria), group('🛒 Supermercado', p.super),
      group('🥩 Carnicería', p.carniceria), group('🥖 Panadería', p.panaderia),
      group('⚖️ Cuesta casi lo mismo', p.same), group('🔎 Sin comparación entre lugares', p.unknown),
      source(), otherChains());
  }
  document.getElementById('guide-face').addEventListener('click', askGuide);
  $ask.addEventListener('click', askGuide);

  // Precios de un artículo: referencia semanal y productos de Jumbo.
  function showPrices(l, i) {
    const m = priceOf(i.name);
    const use = (price, unit) => {
      const item = l.items.find(x => x.id === i.id);
      $dialog.close();
      if (!item) return;
      item.price = price;
      item.t = stamp(item.t);
      save();
      say(`Anoté ${money.format(price)} por ${unit}. Revisa que la cantidad esté en esa medida.`);
    };
    const top = m && m.places[m.places.length - 1].price;
    const bars = m && el('section', { className: 'group' },
      el('h3', {}, `${m.name}, precio por ${m.unit}`),
      ...m.places.map(x => {
        const bar = el('span', { className: 'bar-fill' + (x.place === m.best ? ' best' : '') });
        bar.style.width = Math.round(x.price / top * 100) + '%';
        return el('div', { className: 'compare' },
          el('span', {}, PLACE_TITLES[x.place]), el('b', {}, money.format(x.price)),
          button(`Usar ${money.format(x.price)} de ${PLACE_TITLES[x.place]}`, 'use', () => use(x.price, m.unit), 'Usar'),
          el('span', { className: 'bar-track', 'aria-hidden': 'true' }, bar));
      }),
      el('p', { className: 'verdict' }, m.best ? `Conviene ${PLACES[m.best]}: ${m.less} % menos.`
        : m.places.length > 1 ? 'Cuesta casi lo mismo. Elige por calidad y cercanía.' : `Solo hay precio de referencia en ${PLACES[m.places[0].place]}.`),
      source());
    const results = el('div', { role: 'status' });
    const ask = el('div', {},
      el('p', { className: 'note' }, `Jumbo recibirá el nombre “${i.name}” y tu dirección IP. Nada más de tu lista.`),
      button(`Buscar ${i.name} en Jumbo`, 'primary wide', () => { ask.remove(); results.tabIndex = -1; results.focus(); searchJumbo(i, results, use); }, 'Buscar en Jumbo'));
    openSheet(`${Guia.info(i.name).emoji} ${i.name}`,
      el('p', { className: 'tip' }, Guia.info(i.name).tip), bars,
      el('section', { className: 'group' }, el('h3', {}, 'En Jumbo, hoy'), ask, results), otherChains());
  }

  // Consulta a Jumbo. Se llama solo cuando la persona toca “Buscar en Jumbo”.
  async function searchJumbo(i, results, use) {
    const web = Jumbo.page(i.name);
    show(results, el('p', {}, 'Buscando en Jumbo…'));
    let found;
    try {
      found = (await Jumbo.search(i.name)).filter(p => Guia.isMatch(i.name, p.name));
    } catch (e) {
      show(results, el('p', {}, 'No se pudo consultar ahora. ', outside('Buscar en jumbo.cl', web)));
      return;
    }
    if (!found.length) {
      show(results, el('p', {}, 'No encontré un producto con ese nombre. ', outside('Buscar en jumbo.cl', web)));
      return;
    }
    const best = Guia.cheapest(found);
    show(results,
      el('ul', {}, ...[...found].sort((a, b) => (b === best) - (a === best)).slice(0, 6).map(p => {
        const price = p.byKilo ? p.unit.price : p.price;
        const unit = p.byKilo ? 'kilo' : 'envase';
        return el('li', { className: 'product' },
          el('div', {},
            p === best ? el('b', { className: 'less' }, `Menor precio por ${p.unit.of}`) : null,
            p.url ? outside(p.name, p.url) : el('span', {}, p.name),
            el('small', {}, `${money.format(price)}${p.byKilo ? ' el kilo' : ''}`,
              p.was ? el('s', {}, ' ' + money.format(p.was)) : null,
              p.unit && !p.byKilo ? ` · ${money.format(p.unit.price)} por ${p.unit.of}` : null)),
          button(`Usar ${money.format(price)} de ${p.name}`, 'use', () => use(price, unit), 'Usar'));
      })),
      el('p', { className: 'note' }, 'Precios de ', outside('jumbo.cl', web), '. Pueden cambiar según el local.'));
  }

  // ---------- Diálogos ----------

  // submit recibe los valores y devuelve { field, error } si algo está mal.
  function openDialog({ title, text, fields = [], accept = 'Aceptar', danger, submit }) {
    const inputs = {};
    const errors = {};
    const alertText = id => el('small', { id, className: 'over', role: 'alert' });
    const general = alertText('dialog-error'); // Errores que no son de un campo.
    const rows = fields.map(f => {
      const id = 'f-' + f.name;
      const input = f.options
        ? el('select', { id }, ...f.options.map(o => el('option', { value: o.value }, o.label)))
        : f.file ? el('input', { id, type: 'file' })
        : el(f.multiline ? 'textarea' : 'input', { id, value: f.value || '', autocomplete: 'off' });
      if (f.numeric) input.setAttribute('inputmode', 'decimal');
      input.setAttribute('aria-describedby', id + '-e');
      inputs[f.name] = input;
      errors[f.name] = alertText(id + '-e');
      return el('div', { className: 'field' }, el('label', { htmlFor: id }, f.label), input, errors[f.name]);
    });
    const form = el('form', {
      method: 'dialog', noValidate: true,
      on: {
        submit: async e => {
          e.preventDefault();
          general.textContent = '';
          for (const k in errors) { errors[k].textContent = ''; inputs[k].removeAttribute('aria-invalid'); }
          const values = {};
          for (const k in inputs) values[k] = inputs[k].type === 'file' ? inputs[k].files[0] : inputs[k].value;
          const send = form.querySelector('[type=submit]');
          send.disabled = true;
          const bad = await submit(values);
          send.disabled = false;
          if (!form.isConnected || !$dialog.open) return;
          if (!bad) return $dialog.close();
          if (!bad.field) { general.textContent = bad.error; return; }
          errors[bad.field].textContent = bad.error;
          inputs[bad.field].setAttribute('aria-invalid', 'true');
          inputs[bad.field].focus();
        },
      },
    },
      el('h2', { id: 'dialog-title' }, title),
      text ? el('p', {}, text) : null,
      ...rows, general,
      el('div', { className: 'actions' },
        button('Cancelar', 'plain', () => $dialog.close()),
        el('button', { type: 'submit', className: danger ? 'danger' : 'primary' }, accept)));
    $dialog.setAttribute('aria-labelledby', 'dialog-title');
    $dialog.replaceChildren(form);
    $dialog.showModal();
    if (rows.length) Object.values(inputs)[0].focus();
  }

  function newList() {
    const sorted = [...lists].sort((a, b) => b.createdAt - a.createdAt);
    const fields = [
      { name: 'name', label: 'Nombre' },
      { name: 'budget', label: 'Presupuesto', numeric: true },
    ];
    if (sorted.length) fields.push({
      name: 'from', label: 'Copiar desde la lista...',
      options: [{ value: '', label: 'Ninguna' }, ...sorted.map(l => ({ value: l.id, label: l.name }))],
    });
    openDialog({
      title: 'Nueva lista', fields,
      submit: v => {
        const r = Core.checkList(v.name, v.budget);
        if (r.error) return r;
        const source = lists.find(l => l.id === v.from);
        const now = Date.now();
        const items = source ? source.items.map((i, n) => ({ ...i, id: newId(), checked: false, c: now + n, t: now })) : [];
        const list = { id: newId(), createdAt: now, ...r.value, t: now, items, gone: {} };
        lists.push(list);
        save();
        go(list.id);
      },
    });
  }

  function renameList(l) {
    openDialog({
      title: 'Renombrar lista',
      fields: [{ name: 'name', label: 'Nombre', value: l.name }],
      submit: v => {
        const r = Core.checkList(v.name, '0');
        if (r.error) return r;
        l.name = r.value.name;
        l.t = stamp(l.t);
        save();
      },
    });
  }

  function editBudget(l) {
    openDialog({
      title: 'Editar presupuesto',
      fields: [{ name: 'budget', label: 'Presupuesto', value: plain(l.budget), numeric: true }],
      submit: v => {
        const r = Core.checkList(l.name, v.budget);
        if (r.error) return r;
        l.budget = r.value.budget;
        l.t = stamp(l.t);
        save();
      },
    });
  }

  function editItem(l, i) {
    openDialog({
      title: i ? 'Editar artículo' : 'Añadir artículo',
      fields: [
        { name: 'name', label: 'Nombre', value: i ? i.name : '' },
        { name: 'quantity', label: 'Cantidad', value: i ? plain(i.quantity) : '1', numeric: true },
        { name: 'price', label: 'Precio unitario', value: i ? plain(i.price) : '', numeric: true },
      ],
      submit: v => {
        const r = Core.checkItem(v.name, v.quantity, v.price);
        if (r.error) return r;
        if (i) Object.assign(i, r.value, { t: stamp(i.t) });
        else {
          const c = stamp(Math.max(0, ...l.items.map(x => x.c)));
          const item = { id: newId(), ...r.value, checked: false, c, t: c };
          l.items.push(item);
          save();
          reactToAdd(l, item);
          return;
        }
        save();
      },
    });
  }

  function deleteList(l) {
    openDialog({
      title: '¿Eliminar la lista?',
      text: `«${l.name}» y todos sus artículos se eliminarán.`,
      accept: 'Eliminar', danger: true,
      submit: () => {
        const wasOpen = currentId() === l.id;
        lists = lists.filter(x => x.id !== l.id);
        gone[l.id] = stamp(Math.max(l.t, ...l.items.map(i => i.t)));
        save();
        if (wasOpen) go('');
      },
    });
  }

  function deleteItem(l, i) {
    l.items = l.items.filter(x => x.id !== i.id);
    l.gone[i.id] = stamp(i.t);
    save();
    toast(`Se eliminó «${i.name}»`, 'Deshacer', () => {
      const target = lists.find(x => x.id === l.id);
      if (!target) return;
      i.t = stamp(target.gone[i.id]);
      target.items = target.items.filter(x => x.id !== i.id).concat(i).sort((x, y) => x.c - y.c);
      save();
    });
  }

  // ---------- Sincronizar equipos ----------

  let code = Sync.readCode(String(stored(CODE_KEY) || ''));
  let status = '';
  let syncing = false;
  let again = false;
  let syncTimer;
  const PENDING = 'Sin sincronizar por ahora. Tus cambios están guardados aquí y se enviarán solos.';
  const NEEDS_CODE = 'Este equipo no puede empezar la sincronización porque nunca se vinculó. Empieza en uno que ya haya sincronizado antes, con “Usar en mis equipos”, y escribe aquí el código que te dé.';

  // Incorpora cambios de otro equipo. Conserva los objetos actuales porque un
  // diálogo abierto puede estar editándolos.
  function absorb(other) {
    const before = JSON.stringify([lists, gone]);
    const merged = Core.merge({ lists, gone }, other, Date.now());
    const reuse = (now, old) => (old ? Object.assign(old, now) : now);
    const next = merged.lists.map(l => {
      const old = lists.find(x => x.id === l.id);
      if (old) l.items = l.items.map(i => reuse(i, old.items.find(x => x.id === i.id)));
      return reuse(l, old);
    });
    lists = next;
    gone = merged.gone;
    if (JSON.stringify([lists, gone]) !== before) store();
  }

  const snapshot = state => JSON.stringify(Core.merge(state, { lists: [], gone: {} }, Date.now()));

  // Junta las listas de este equipo con la copia de internet. Con "to", las lleva a otra clave.
  async function exchange(withCode, to) {
    const box = await Sync.open(to || withCode);
    for (let tries = 0; tries < 6; tries++) {
      const saved = await Sync.read(box);
      if (withCode !== code) return;
      if (saved) keep(PERMIT_KEY, box.id);
      if (saved) absorb(Core.cleanState(saved.value));
      const mine = { lists, gone };
      if (saved && snapshot(mine) === snapshot(Core.cleanState(saved.value))) return;
      if (await Sync.write(box, saved ? saved.etag : null, mine, stored(PERMIT_KEY))) return keep(PERMIT_KEY, box.id);
    }
    throw new Error('busy');
  }

  async function sync() {
    const mine = code;
    if (!mine || !API) return;
    if (navigator.onLine === false) { status = PENDING; showStatus(); return; }
    if (syncing) { again = true; return; }
    syncing = true;
    try {
      await exchange(mine);
      status = 'Sincronizado a las ' + new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      if (e.closed && mine === code) closedElsewhere();
      else if (e.denied && mine === code) endSync('denied');
      else status = PENDING;
    }
    syncing = false;
    showStatus();
    if (again) { again = false; syncSoon(200); }
  }

  function syncSoon(ms) {
    clearTimeout(syncTimer);
    if (code && API) syncTimer = setTimeout(sync, ms);
  }

  // Actualiza solo el texto, para no redibujar la pantalla.
  function showStatus() {
    const node = document.getElementById('sync-status');
    if (node) node.textContent = status;
  }

  const keep = (key, value) => {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch (e) {
      toast('No se pudo guardar en este equipo');
    }
  };

  function setCode(value) {
    code = value;
    status = value ? 'Sincronizando…' : '';
    keep(CODE_KEY, value);
    if (value) keep(CLOSED_KEY, null);
    render();
  }

  // Pasa a la clave nueva, cuya copia ya está en internet.
  function useNext(next) {
    setCode(next);
    keep(NEXT_KEY, null);
    syncSoon(200);
  }

  // Otro equipo cambió la clave o borró la copia.
  function closedElsewhere() {
    const next = Sync.readCode(String(stored(NEXT_KEY) || ''));
    if (next) return useNext(next);
    endSync(true);
  }

  // Deja de sincronizar y explica por qué. Las listas siguen en el equipo.
  function endSync(reason) {
    keep(CLOSED_KEY, reason);
    setCode(null);
  }

  // Se queda hasta que se vuelva a sincronizar o se cierre. No supone que otro equipo siga
  // sincronizando: quizás la copia se borró para todos.
  const closedNotice = () => el('div', { className: 'hint' },
    el('p', {}, stored(CLOSED_KEY) === 'denied' ? NEEDS_CODE
      : 'Este equipo dejó de sincronizar porque desde otro se cambió la clave o se borró la copia. Tus listas siguen aquí. Si quieres retomarla, toca “Usar en mis equipos”.'),
    button('Entendido, cerrar aviso', 'link', () => { keep(CLOSED_KEY, null); render(); }, 'Entendido'));

  function syncPanel() {
    // La clave guardada se conserva para retomar la sincronización más adelante.
    if (!API) return code ? [el('p', { className: 'status' }, 'Sincronización en pausa. Tus listas siguen en este equipo.')] : [];
    if (!code) return [
      stored(CLOSED_KEY) ? closedNotice() : el('p', { className: 'status' }, 'Sincronización automática apagada'),
      button('Usar en mis equipos', 'link', chooseSync),
    ];
    return [
      Sync.wasShown(code) ? el('p', { className: 'hint' }, 'Tu clave de sincronización se podía ver en pantalla. Cámbiala para que la anterior deje de servir.') : null,
      el('p', { id: 'sync-status', className: 'status' }, status),
      button('Vincular otro equipo', 'link', shareCode),
      button('Cambiar la clave', 'link', changeKey),
      button('Dejar de sincronizar', 'link', stopSync),
    ];
  }

  const option = (title, text, next) => el('button', { type: 'button', className: 'option', on: { click: () => { $dialog.close(); next(); } } },
    el('strong', {}, title), el('small', {}, text));

  // Una sola entrada para las dos mitades de lo mismo: dar un código o escribirlo.
  function chooseSync() {
    openSheet('Usar en mis equipos',
      el('p', {}, 'Verás las mismas listas en tu iPhone, tu iPad u otro equipo.'),
      option('Mis listas están en este equipo', 'Te daré un código para escribirlo en el otro.', startSync),
      option('Tengo un código', 'Lo muestra el otro equipo, al tocar la opción de arriba o “Vincular otro equipo”.', joinSync),
      el('p', { className: 'note' }, 'La copia de internet va cifrada y solo tus equipos pueden leerla. Sin conexión, la app sigue funcionando.'));
  }

  function startSync() {
    openDialog({
      title: 'Sincronizar mis equipos',
      text: 'Se guardará en internet una copia cifrada de tus listas, para verlas iguales en los equipos que vincules. Puedes borrarla cuando quieras. Hazlo en un solo equipo; en los demás escribirás un código.',
      accept: 'Sincronizar',
      submit: async () => {
        const next = Sync.newCode();
        try {
          const box = await Sync.open(next);
          await Sync.write(box, null, { lists, gone }, stored(PERMIT_KEY));
          if (!$dialog.open) return Sync.close(box).catch(() => {}); // Canceló mientras se guardaba.
          keep(PERMIT_KEY, box.id);
        } catch (e) {
          return { error: e.denied ? NEEDS_CODE : 'No se pudo sincronizar. Intenta de nuevo con internet.' };
        }
        setCode(next);
        sync();
        // Después de cerrarse esta ventana: si no, su aviso de cierre anularía el código.
        $dialog.addEventListener('close', shareCode, { once: true });
      },
    });
  }

  // ---------- Pasar listas con un archivo ----------

  function chooseFile() {
    openSheet('Pasar listas con un archivo',
      el('p', {}, 'Sirve sin internet y sin dejar copias en la nube. Hazlo cada vez que quieras pasar los cambios: esto no activa la sincronización automática.'),
      option('Enviar mis listas', 'Por AirDrop o como prefieras.', sendFile),
      option('Recibir un archivo', 'Se juntará con las listas de este equipo.', receiveFile));
  }

  async function sendFile() {
    if (!lists.length) return toast('Aún no hay listas para enviar');
    const box = el('div', { role: 'status' }, el('p', {}, 'Preparando el archivo…'));
    openSheet('Enviar mis listas', box);
    let pack;
    try {
      pack = await Sync.pack({ lists, gone });
    } catch (e) {
      show(box, el('p', { className: 'over' }, 'No se pudo preparar el archivo.'));
      return;
    }
    const day = new Date().toLocaleDateString('sv');
    const file = new File([pack.body], `lista-super-${day}.txt`, { type: 'text/plain' });
    const canShare = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
    show(box,
      el('p', {}, '1. Envía el archivo. En el otro equipo, guárdalo en Archivos.'),
      button(canShare ? 'Enviar archivo' : 'Descargar archivo', 'primary wide', async () => {
        if (!canShare) return download(file);
        try {
          await navigator.share({ files: [file] });
        } catch (e) {
          if (e.name !== 'AbortError') download(file);
        }
      }),
      el('p', {}, '2. En el otro equipo toca “Pasar listas con un archivo”, luego “Recibir un archivo”, y escribe este código:'),
      el('p', { className: 'pass' }, pack.code),
      el('p', { className: 'note' }, 'El archivo va cifrado: sin el código no se puede leer. Deja esta ventana abierta hasta terminar y no envíes el código junto con el archivo.'));
  }

  function download(file) {
    const url = URL.createObjectURL(file);
    el('a', { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function receiveFile() {
    openDialog({
      title: 'Recibir un archivo',
      text: 'Se juntará con las listas de este equipo. Si algo cambió en los dos, queda lo más reciente.',
      fields: [{ name: 'file', label: 'Archivo', file: true }, { name: 'code', label: 'Código que muestra el otro equipo' }],
      accept: 'Juntar listas',
      submit: async v => {
        if (!v.file) return { field: 'file', error: 'Elige el archivo que recibiste.' };
        const body = v.file.size < 2e6 ? await v.file.text().catch(() => '') : '';
        if (!Sync.isPack(body)) return { field: 'file', error: 'Ese archivo no es de Lista Súper.' };
        const pass = Sync.readPass(v.code);
        if (!pass) return { field: 'code', error: 'El código tiene 12 letras y números.' };
        let state;
        try {
          state = Core.cleanState(await Sync.unpack(body, pass));
        } catch (e) {
          return { field: 'code', error: 'El código no corresponde a ese archivo.' };
        }
        if (!$dialog.open) return; // Canceló mientras se abría.
        absorb(state);
        syncSoon(200);
        toast('Listas juntadas');
      },
    });
  }

  // Muestra un código temporal. Al cerrar la ventana deja de servir.
  async function shareCode() {
    const box = el('div', { role: 'status' }, el('p', {}, 'Creando el código…'));
    openSheet('Vincular otro equipo',
      el('p', {}, 'En el otro equipo abre Lista Súper, toca “Usar en mis equipos”, luego “Tengo un código”, y escribe este. Sirve una sola vez, para un equipo. No lo compartas con nadie más.'), box);
    let offer = null;
    let closed = false;
    let timer;
    $dialog.addEventListener('close', () => {
      closed = true;
      clearInterval(timer);
      if (offer) offer.cancel();
    }, { once: true });
    try {
      // La copia debe existir antes de ofrecerla.
      await exchange(code);
      offer = await Sync.offer(code);
    } catch (e) {
      show(box, el('p', { className: 'over' }, 'No se pudo crear el código. Intenta de nuevo con internet.'));
      return;
    }
    if (closed) return offer.cancel();
    const end = Date.now() + offer.life;
    const left = el('p', { className: 'note' });
    const tick = () => {
      const s = Math.ceil((end - Date.now()) / 1000);
      if (s > 0) {
        left.textContent = `Vence en ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. Deja esta ventana abierta hasta terminar.`;
        return;
      }
      clearInterval(timer);
      show(box, el('p', {}, 'El código venció. Cierra esta ventana y crea otro.'));
    };
    tick();
    timer = setInterval(tick, 1000);
    // El contador queda fuera de la zona que se lee en voz alta, para no repetirlo cada segundo.
    box.after(left);
    show(box, el('p', { className: 'pass' }, offer.text),
      button('Copiar código', 'link', async () => {
        try {
          await navigator.clipboard.writeText(offer.text);
          toast('Código copiado');
        } catch (e) {
          toast('No se pudo copiar. Escríbelo en el otro equipo.');
        }
      }));
  }

  function joinSync() {
    openDialog({
      title: 'Tengo un código',
      text: 'Créalo en el otro equipo, con “Vincular otro equipo”. Las listas de los dos se juntarán.',
      fields: [{ name: 'code', label: 'Código' }],
      accept: 'Vincular',
      submit: async v => {
        const pass = Sync.readPass(v.code);
        if (!pass) return { field: 'code', error: 'El código tiene 12 letras y números. Los códigos más largos ya no se usan.' };
        let value;
        try {
          value = await Sync.claim(pass);
        } catch (e) {
          return { field: 'code', error: 'No se pudo vincular. Revisa tu conexión y crea otro código.' };
        }
        if (!value) return { field: 'code', error: 'Ese código venció, ya se usó o tiene un error. Crea otro en el otro equipo.' };
        setCode(value);
        sync();
      },
    });
  }

  function changeKey() {
    openDialog({
      title: '¿Cambiar la clave?',
      text: 'La clave actual dejará de servir y se borrará su copia de internet. Este equipo conserva todo y sigue sincronizando. Los demás conservan sus listas, pero tendrás que vincularlos otra vez.',
      accept: 'Cambiar la clave',
      submit: async () => {
        const old = code;
        // Se guarda antes de usarla: si algo se corta, el próximo intento sigue con la misma.
        const next = Sync.readCode(String(stored(NEXT_KEY) || '')) || Sync.newCode();
        keep(NEXT_KEY, next);
        try {
          await exchange(old);
          await exchange(old, next);
          await Sync.close(await Sync.open(old));
        } catch (e) {
          if (code === next) return;
          if (!e.closed) return { error: 'No se pudo cambiar. La clave anterior sigue activa; intenta de nuevo con internet.' };
        }
        if (code !== next) useNext(next);
        toast('Clave cambiada. La anterior ya no sirve.');
      },
    });
  }

  // Borra la copia de internet, y la nueva si un cambio de clave quedó a medias.
  async function closeCopies() {
    const next = Sync.readCode(String(stored(NEXT_KEY) || ''));
    try {
      for (const c of [code, next].filter(Boolean)) await Sync.close(await Sync.open(c));
    } catch (e) {
      return { field: 'what', error: 'No se pudo borrar la copia. Intenta de nuevo con internet.' };
    }
  }

  function stopSync() {
    openDialog({
      title: '¿Dejar de sincronizar?',
      text: 'Puedes desvincular solo este equipo o todos, borrando además la copia de internet. En los dos casos cada equipo conserva sus listas.',
      fields: [{
        name: 'what', label: 'Qué quieres hacer',
        options: [{ value: 'one', label: 'Solo este equipo' }, { value: 'all', label: 'Todos, y borrar la copia' }],
      }],
      accept: 'Dejar de sincronizar', danger: true,
      submit: async v => {
        if (v.what === 'all') {
          const failed = await closeCopies();
          if (failed) return failed;
          keep(NEXT_KEY, null);
          toast('Copia de internet borrada');
        }
        setCode(null);
        keep(CLOSED_KEY, null);
        render();
      },
    });
  }

  // Quita del equipo todo lo que guardó la app. Queda solo el permiso para volver a
  // sincronizar: sin él, quien borra su único equipo no podría crear otra copia.
  function wipeDevice() {
    const linked = Boolean(code && API);
    openDialog({
      title: '¿Borrar todo de este equipo?',
      text: 'Se eliminarán tus listas, precios y ajustes de este equipo. No se puede deshacer.' +
        (linked ? ' Tus otros equipos conservan sus listas.' : ' Si no están en otro equipo, se pierden.'),
      fields: linked ? [{
        name: 'what', label: 'Copia cifrada de internet',
        options: [{ value: 'keep', label: 'Conservarla para mis otros equipos' }, { value: 'all', label: 'Borrarla también' }],
      }] : [],
      accept: 'Borrar todo', danger: true,
      submit: async v => {
        if (v.what === 'all') {
          const failed = await closeCopies();
          if (failed) return failed;
        }
        lists = [];
        gone = {};
        market = null;
        said = null;
        setCode(null);
        try {
          for (const key of Object.keys(localStorage)) if (key.startsWith('lista-super') && key !== PERMIT_KEY) localStorage.removeItem(key);
        } catch (e) {
          return { error: 'No se pudo borrar en este equipo.' };
        }
        Theme.set('auto');
        history.replaceState(null, '', '#/');
        render();
        toast('Se borró todo de este equipo');
      },
    });
  }

  function showPrivacy() {
    const part = (title, ...text) => el('section', { className: 'group' }, el('h3', {}, title), ...text.map(t => el('p', {}, t)));
    openSheet('Privacidad',
      part('Qué se guarda', 'Tus listas, presupuestos y precios quedan en este equipo. La app no pide nombre, correo ni ubicación, y no usa publicidad, estadísticas ni inteligencia artificial.',
        'En el equipo se guardan sin cifrar: quien pueda abrirlo puede verlas. Protégelo con su código de bloqueo.'),
      part('Si sincronizas', 'Se guarda además una copia cifrada en un servicio de alojamiento en la nube, en Estados Unidos, solo para que tus equipos muestren lo mismo. La clave está en tus equipos: el servicio no puede leer las listas. Sí puede saber cuándo te conectas y el tamaño aproximado de la copia, que se queda ahí hasta que la borres.'),
      part('Si pasas listas con un archivo', 'El archivo va cifrado y se abre solo con el código que muestra el equipo que lo envía. No pasa por el servicio en la nube. Puedes borrarlo de Archivos después de usarlo.'),
      part('Si buscas precios', 'Tu equipo consulta a Jumbo solo si tocas “Buscar en Jumbo”, y envía el nombre de ese artículo. Las demás comparaciones se hacen en tu equipo.'),
      part('Datos de conexión', 'GitHub, que publica esta página y los precios de ODEPA, recibe tu dirección IP, como cualquier sitio que visitas. También la recibe el servicio en la nube si sincronizas, y Jumbo si buscas precios.'),
      part('Cómo borrar tus datos', 'El botón de abajo borra las listas, los precios y los ajustes de este equipo y, si quieres, la copia de internet. Queda solo un permiso para volver a sincronizar, que no abre tus listas.'),
      button('Borrar todo de este equipo', 'link', () => { $dialog.close(); wipeDevice(); }),
      el('p', { className: 'note' }, 'Dudas o solicitudes sobre tus datos: usa el contacto de ', outside('lourcastillo.github.io', '/'), '.'));
  }

  // ---------- Avisos ----------

  let toastTimer;
  function toast(message, action, run) {
    clearTimeout(toastTimer);
    const hide = () => { $toast.replaceChildren(); $toast.classList.remove('show'); };
    $toast.replaceChildren(el('span', {}, message),
      ...(action ? [button(action, 'undo', () => { hide(); run(); })] : []));
    $toast.classList.add('show');
    toastTimer = setTimeout(hide, 6000);
  }

  addEventListener('hashchange', () => { said = null; render(); scrollTo(0, 0); });
  // Otra pestaña guardó cambios o cambió el código.
  addEventListener('storage', e => {
    // Otra pestaña borró todo: se empieza de cero para no volver a guardar las listas.
    if (e.key === null || (e.key === KEY && e.newValue === null)) return location.reload();
    if (e.key === KEY || e.key === GONE_KEY) absorb(load());
    if (e.key === CODE_KEY) { code = Sync.readCode(String(stored(CODE_KEY) || '')); render(); sync(); }
  });
  render();

  loadMarket();
  sync();
  addEventListener('offline', render);
  // La segunda vez trae lo que otro equipo haya enviado al volver a la vez.
  addEventListener('online', () => { render(); sync(); syncSoon(5000); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, 30000);

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
