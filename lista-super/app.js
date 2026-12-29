(function () {
  'use strict';

  const KEY = 'lista-super-v1';
  const GONE_KEY = 'lista-super-gone';
  const CODE_KEY = 'lista-super-code';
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
    renderHome(open);
    renderDetail(open);
  }

  const portfolioLink = () => el('a', { className: 'portfolio', href: '/portafolio/#projects' }, '← Volver al Portfolio');

  function renderHome(open) {
    const sorted = [...lists].sort((a, b) => b.createdAt - a.createdAt);
    show($home,
      portfolioLink(),
      el('header', { className: 'bar' },
        el('h1', { id: 'home-title' }, 'Listas de la compra'),
        button('Crear lista', 'add', newList, '+')),
      installHint(),
      sorted.length
        ? el('ul', { className: 'cards' }, ...sorted.map(l => listCard(l, open)))
        : el('p', { className: 'empty' }, 'Aún no hay listas. Toca + para crear una.'),
      el('footer', {}, ...syncPanel(), credits()));
  }

  const credits = () => el('p', { className: 'credits' },
    `© ${2026} `,
    el('a', { href: 'https://www.psep.cl/', target: '_blank', rel: 'noopener' }, 'psep.cl'),
    '. Créditos por el desarrollo.');

  function listCard(l, open) {
    const s = Core.summary(l);
    return el('li', { className: 'card' + (l === open ? ' active' : '') },
      el('a', { href: '#/' + encodeURIComponent(l.id), 'aria-label': 'Abrir ' + l.name },
        el('strong', {}, l.name),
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

  function itemRow(l, i) {
    const check = el('input', {
      type: 'checkbox', checked: i.checked,
      'aria-label': i.checked ? `Desmarcar ${i.name} como comprado` : `Marcar ${i.name} como comprado`,
      on: { change: () => { i.checked = check.checked; i.t = stamp(i.t); save(); } },
    });
    return el('li', { className: i.checked ? 'done' : '' },
      el('label', { className: 'check' }, check),
      el('button', { type: 'button', className: 'item', 'aria-label': 'Editar ' + i.name, on: { click: () => editItem(l, i) } },
        el('span', {}, i.name),
        el('small', {}, `${number.format(i.quantity)} × ${money.format(i.price)}`)),
      el('span', { className: 'amount' }, money.format(i.quantity * i.price)),
      button('Eliminar ' + i.name, 'remove', () => deleteItem(l, i), '×'));
  }

  // ---------- Diálogos ----------

  // submit recibe los valores y devuelve { field, error } si algo está mal.
  function openDialog({ title, text, fields = [], accept = 'Aceptar', danger, submit }) {
    const inputs = {};
    const errors = {};
    const rows = fields.map(f => {
      const id = 'f-' + f.name;
      const input = f.options
        ? el('select', { id }, ...f.options.map(o => el('option', { value: o.value }, o.label)))
        : el(f.multiline ? 'textarea' : 'input', { id, value: f.value || '', autocomplete: 'off' });
      if (f.numeric) input.setAttribute('inputmode', 'decimal');
      input.setAttribute('aria-describedby', id + '-e');
      inputs[f.name] = input;
      errors[f.name] = el('small', { id: id + '-e', className: 'over', role: 'alert' });
      return el('div', { className: 'field' }, el('label', { htmlFor: id }, f.label), input, errors[f.name]);
    });
    const form = el('form', {
      method: 'dialog', noValidate: true,
      on: {
        submit: async e => {
          e.preventDefault();
          for (const k in errors) { errors[k].textContent = ''; inputs[k].removeAttribute('aria-invalid'); }
          const values = {};
          for (const k in inputs) values[k] = inputs[k].value;
          const send = form.querySelector('[type=submit]');
          send.disabled = true;
          const bad = await submit(values);
          send.disabled = false;
          if (!form.isConnected || !$dialog.open) return;
          if (!bad) return $dialog.close();
          errors[bad.field].textContent = bad.error;
          inputs[bad.field].setAttribute('aria-invalid', 'true');
          inputs[bad.field].focus();
        },
      },
    },
      el('h2', { id: 'dialog-title' }, title),
      text ? el('p', {}, text) : null,
      ...rows,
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
          l.items.push({ id: newId(), ...r.value, checked: false, c, t: c });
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

  async function exchange(withCode) {
    const box = await Sync.open(withCode);
    for (let tries = 0; tries < 6; tries++) {
      const saved = await Sync.read(box);
      if (withCode !== code) return;
      if (saved) absorb(Core.cleanState(saved.value));
      const mine = { lists, gone };
      if (saved && snapshot(mine) === snapshot(Core.cleanState(saved.value))) return;
      if (await Sync.write(box, saved ? saved.etag : null, mine)) return;
    }
    throw new Error('busy');
  }

  async function sync() {
    if (!code) return;
    if (syncing) { again = true; return; }
    syncing = true;
    try {
      await exchange(code);
      status = 'Sincronizado a las ' + new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      status = 'Sin sincronizar. Se reintentará con conexión.';
    }
    syncing = false;
    showStatus();
    if (again) { again = false; syncSoon(200); }
  }

  function syncSoon(ms) {
    clearTimeout(syncTimer);
    if (code) syncTimer = setTimeout(sync, ms);
  }

  // Actualiza solo el texto, para no redibujar la pantalla.
  function showStatus() {
    const node = document.getElementById('sync-status');
    if (node) node.textContent = status;
  }

  function setCode(value) {
    code = value;
    status = value ? 'Sincronizando…' : '';
    try {
      if (value) localStorage.setItem(CODE_KEY, JSON.stringify(value));
      else localStorage.removeItem(CODE_KEY);
    } catch (e) {
      toast('No se pudo guardar en este equipo');
    }
    render();
  }

  function syncPanel() {
    if (!code) return [
      button('Sincronizar mis equipos', 'link', startSync),
      button('Ya tengo un código', 'link', joinSync),
    ];
    return [
      el('p', { id: 'sync-status', className: 'status' }, status),
      button('Vincular otro equipo', 'link', shareCode),
      button('Dejar de sincronizar', 'link', stopSync),
    ];
  }

  function startSync() {
    openDialog({
      title: 'Sincronizar mis equipos',
      text: 'Tus listas se guardarán cifradas en internet y se verán iguales en los equipos que vincules. Hazlo en un solo equipo; en los demás usa “Ya tengo un código”.',
      accept: 'Crear código',
      submit: () => {
        setCode(Sync.newCode());
        sync();
        setTimeout(shareCode);
      },
    });
  }

  function shareCode() {
    openDialog({
      title: 'Vincular otro equipo',
      text: 'En el otro equipo abre Lista Súper, toca “Ya tengo un código” y escribe este. Quien lo tenga puede ver y cambiar tus listas.',
      fields: [{ name: 'code', label: 'Código', value: Sync.showCode(code) }],
      accept: 'Copiar código',
      submit: async v => {
        try {
          await navigator.clipboard.writeText(v.code);
          toast('Código copiado');
        } catch (e) {
          return { field: 'code', error: 'No se pudo copiar. Escríbelo en el otro equipo.' };
        }
      },
    });
    document.getElementById('f-code').readOnly = true;
  }

  function joinSync() {
    openDialog({
      title: 'Ya tengo un código',
      text: 'Está en el otro equipo, en “Vincular otro equipo”. Las listas de los dos se juntarán.',
      fields: [{ name: 'code', label: 'Código' }],
      accept: 'Vincular',
      submit: async v => {
        const value = Sync.readCode(v.code);
        if (!value) return { field: 'code', error: 'El código tiene 20 letras y números. Revisa que esté completo.' };
        try {
          if (!await Sync.read(await Sync.open(value))) return { field: 'code', error: 'Ese código no existe. Revísalo en el otro equipo.' };
        } catch (e) {
          return { field: 'code', error: 'No se pudo conectar. Intenta de nuevo con internet.' };
        }
        setCode(value);
        sync();
      },
    });
  }

  function stopSync() {
    openDialog({
      title: '¿Dejar de sincronizar?',
      text: 'Este equipo conserva sus listas, pero ya no recibirá ni enviará cambios. Para volver a vincularlo necesitarás el código de otro equipo.',
      accept: 'Dejar de sincronizar', danger: true,
      submit: () => setCode(null),
    });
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

  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  // Otra pestaña guardó cambios o cambió el código.
  addEventListener('storage', e => {
    if (e.key === KEY || e.key === GONE_KEY) absorb(load());
    if (e.key === CODE_KEY) { code = Sync.readCode(String(stored(CODE_KEY) || '')); render(); sync(); }
  });
  render();

  sync();
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, 30000);

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
