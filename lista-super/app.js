(function () {
  'use strict';

  const KEY = 'lista-super-v1';
  const $home = document.getElementById('home');
  const $detail = document.getElementById('detail');
  const $dialog = document.getElementById('dialog');
  const $toast = document.getElementById('toast');

  const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
  const number = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 3 });
  const date = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
  const plain = n => String(n).replace('.', ',');
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  let lists = load();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(saved) ? saved.map(Core.cleanList).filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(lists));
    } catch (e) {
      toast('No se pudo guardar en este equipo');
    }
    render();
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

  function renderHome(open) {
    const sorted = [...lists].sort((a, b) => b.createdAt - a.createdAt);
    show($home,
      el('header', { className: 'bar' },
        el('h1', { id: 'home-title' }, 'Listas de la compra'),
        button('Crear lista', 'add', newList, '+')),
      installHint(),
      sorted.length
        ? el('ul', { className: 'cards' }, ...sorted.map(l => listCard(l, open)))
        : el('p', { className: 'empty' }, 'Aún no hay listas. Toca + para crear una.'),
      el('footer', {}, button('Pegar lista de otro equipo', 'link', pasteList), credits()));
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
        : el('p', { className: 'empty' }, 'No has agregado ítems a la lista aún'),
      el('footer', {}, button('Copiar lista para otro equipo', 'link', () => copyList(l))));
  }

  function itemRow(l, i) {
    const check = el('input', {
      type: 'checkbox', checked: i.checked,
      'aria-label': i.checked ? `Desmarcar ${i.name} como comprado` : `Marcar ${i.name} como comprado`,
      on: { change: () => { i.checked = check.checked; save(); } },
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
        submit: e => {
          e.preventDefault();
          for (const k in errors) { errors[k].textContent = ''; inputs[k].removeAttribute('aria-invalid'); }
          const values = {};
          for (const k in inputs) values[k] = inputs[k].value;
          const bad = submit(values);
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
        const items = source ? source.items.map(i => ({ ...i, id: newId(), checked: false })) : [];
        const list = { id: newId(), createdAt: Date.now(), ...r.value, items };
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
        if (i) Object.assign(i, r.value);
        else l.items.push({ id: newId(), ...r.value, checked: false });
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
        lists = lists.filter(x => x !== l);
        save();
        if (wasOpen) go('');
      },
    });
  }

  function deleteItem(l, i) {
    const at = l.items.indexOf(i);
    l.items.splice(at, 1);
    save();
    toast(`Se eliminó «${i.name}»`, 'Deshacer', () => {
      const target = lists.find(x => x.id === l.id);
      if (!target) return;
      target.items.splice(at, 0, i);
      save();
    });
  }

  // ---------- Pasar una lista a otro equipo ----------

  async function copyList(l) {
    const code = Core.encodeList(l);
    try {
      await navigator.clipboard.writeText(code);
      toast('Copiada. En el otro equipo toca “Pegar lista de otro equipo”.');
    } catch (e) {
      openDialog({
        title: 'Copia este texto',
        text: 'Pégalo en el otro equipo con “Pegar lista de otro equipo”.',
        fields: [{ name: 'code', label: 'Lista', value: code, multiline: true }],
        submit: () => null,
      });
    }
  }

  function pasteList() {
    openDialog({
      title: 'Pegar lista de otro equipo',
      text: 'Si esa lista ya está en este equipo, se reemplaza por la que pegues.',
      fields: [{ name: 'code', label: 'Lista copiada', multiline: true }],
      submit: v => {
        const list = Core.decodeList(v.code);
        if (!list) return { field: 'code', error: 'Ese texto no es una lista copiada o está incompleto' };
        lists = lists.filter(l => l.id !== list.id).concat(list);
        save();
        go(list.id);
      },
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
  addEventListener('storage', e => { if (e.key === KEY) { $dialog.close(); lists = load(); render(); } });
  render();

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
