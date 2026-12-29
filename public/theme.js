// Jasny motyw na start. Wybór ciemnego zostaje w przeglądarce. Ładowane w <head>, żeby strona nie mignęła innym kolorem.
(() => {
  const root = document.documentElement;
  const read = () => { try { return localStorage.getItem('motyw') === 'dark'; } catch { return false; } };
  const paint = dark => {
    root.dataset.theme = dark ? 'dark' : 'light';
    for (const b of document.querySelectorAll('[data-theme-switch]')) {
      const t = dark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw', s = b.querySelector('span');
      if (s) s.textContent = t; else { b.setAttribute('aria-label', t); b.title = t; }
    }
  };
  paint(read());
  addEventListener('DOMContentLoaded', () => paint(read()));
  addEventListener('storage', e => { if (e.key === 'motyw' || e.key === null) paint(read()); });
  addEventListener('click', e => {
    if (!e.target.closest?.('[data-theme-switch]')) return;
    const dark = root.dataset.theme !== 'dark';
    try { localStorage.setItem('motyw', dark ? 'dark' : 'light'); } catch {}
    root.classList.add('swap'); paint(dark); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('swap')));
  });
})();
