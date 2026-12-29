// Tema claro, oscuro o el del equipo. Se carga antes de dibujar para que la pantalla no parpadee.
(function () {
  'use strict';

  const KEY = 'lista-super-tema';
  const root = document.documentElement;
  const metas = [...document.querySelectorAll('meta[name=theme-color]')];
  const original = metas.map(m => m.content);

  // 'light', 'dark' o 'auto'.
  function get() {
    try {
      const saved = localStorage.getItem(KEY);
      return saved === 'light' || saved === 'dark' ? saved : 'auto';
    } catch (e) { return 'auto'; }
  }

  function apply(theme) {
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
    // El color de la barra del navegador. La primera etiqueta es la clara y la segunda, la oscura.
    metas.forEach((m, n) => { m.content = original[theme === 'auto' ? n : theme === 'light' ? 0 : 1]; });
  }

  // false si el equipo no deja guardar; igual cambia hasta cerrar la app.
  function set(theme) {
    apply(theme);
    try {
      if (theme === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, theme);
      return true;
    } catch (e) { return false; }
  }

  addEventListener('storage', e => { if (e.key === KEY || e.key === null) apply(get()); });
  apply(get());
  window.Theme = { get, set };
})();
