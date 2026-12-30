// Odnośnik do konta w nagłówku.
fetch('/api/auth/me').then(r => r.json()).then(d => { if (!d.user) return; document.getElementById('me').textContent = 'Moje konto'; }).catch(() => {});

// Karuzela szablonów: sama powoli płynie, staje pod kursorem i daje się przeciągnąć. Po użyciu strzałki czeka chwilę, zanim znów ruszy.
const reel = document.getElementById('reel');
if (reel && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const track = reel.firstElementChild, own = [...track.children], PACE = 28; // px na sekundę
  let set, run, rest = 0, over = false, from = null, moved = 0, glide;
  const copy = () => own.map(a => { const c = a.cloneNode(true); c.tabIndex = -1; c.setAttribute('aria-hidden', 'true'); return c; });
  track.prepend(...copy()); for (let i = 0; i < Math.ceil(Math.max(screen.width, innerWidth) / (own.length * 250)); i++) track.append(...copy());
  reel.classList.add('live'); const arrows = document.querySelectorAll('[data-go]'); for (const b of arrows) b.hidden = false;
  const step = () => own[1].offsetLeft - own[0].offsetLeft;
  const edge = () => (reel.clientWidth - own[0].offsetWidth) / 2; // jeden szablon jest dokładnie na środku
  const at = () => run ? run.currentTime / 1000 * PACE : 0;
  const to = px => { run.currentTime = ((px % set) + set) % set / PACE * 1000; };
  function build() { const old = set ? at() / set : 0; set = step() * own.length; track.style.marginLeft = -set + 'px'; run?.cancel(); run = track.animate([{ transform: 'none' }, { transform: `translateX(${-set}px)` }], { duration: set / PACE * 1000, iterations: Infinity }); to(old * set); flow(); }
  // Zwalnia i rusza łagodnie zamiast nagle.
  let speed = 1, tick; function flow() { cancelAnimationFrame(tick); const aim = rest || over || from !== null || glide ? 0 : 1; (function go() { speed += (aim - speed) * .12; if (Math.abs(aim - speed) < .02) speed = aim; run.playbackRate = speed; if (speed !== aim) tick = requestAnimationFrame(go); })(); }
  function slide(px) { cancelAnimationFrame(glide); const a = at(), t = performance.now(); (function go(now) { const k = Math.min(1, Math.max(0, (now - t) / 450)); to(a + px * (1 - (1 - k) ** 3)); glide = k < 1 ? requestAnimationFrame(go) : 0; if (!glide) flow(); })(t); flow(); }
  build(); to(-edge()); new ResizeObserver(() => { if (step() * own.length !== set) build(); }).observe(own[0]);
  for (const b of arrows) b.addEventListener('click', () => { const go = +b.dataset.go; clearTimeout(rest); rest = setTimeout(() => { rest = 0; flow(); }, 6000); const w = step(), n = (at() + edge()) / w; slide(((go > 0 ? Math.floor(n + 1.05) : Math.ceil(n - 1.05)) - n) * w); });
  reel.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { over = true; flow(); } });
  reel.addEventListener('pointerleave', () => { over = false; flow(); });
  reel.addEventListener('pointerdown', e => { if (e.button) return; cancelAnimationFrame(glide); glide = 0; from = e.clientX; moved = 0; });
  addEventListener('pointermove', e => { if (from === null) return; const dx = e.clientX - from; if (!moved && Math.abs(dx) < 6) return; if (!moved) { reel.classList.add('drag'); flow(); run.playbackRate = speed = 0; } moved = 1; from = e.clientX; to(at() - dx); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (from === null) return; from = null; reel.classList.remove('drag'); flow(); });
  reel.addEventListener('dragstart', e => e.preventDefault());
  reel.addEventListener('click', e => { if (moved) e.preventDefault(); moved = 0; }, true); // przeciągnięcie to nie kliknięcie
  reel.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); to(at() + e.deltaX); } }, { passive: false });
  reel.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; over = true; reel.scrollLeft = 0; const px = own.indexOf(e.target) * step() - edge(); track.style.marginLeft = (px < 0 ? 0 : -set) + 'px'; slide(((px - at()) % set + set * 1.5) % set - set / 2); });
  reel.addEventListener('focusout', () => { over = reel.matches(':hover'); flow(); });
}

// Szablony dla branż: przyciski pokazują jedną branżę naraz. Bez skryptu widać wszystkie po kolei.
const trades = [...document.querySelectorAll('.trade')];
if (trades.length) {
  const bar = document.createElement('div'), show = n => trades.forEach((t, i) => { t.hidden = i !== n; bar.children[i].setAttribute('aria-pressed', i === n); });
  bar.className = 'pick'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Branża');
  trades.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t.querySelector('h3').textContent; b.onclick = () => show(i); bar.append(b); });
  trades[0].before(bar); show(0);
}
