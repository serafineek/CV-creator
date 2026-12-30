// Po dwa kolejne szablony dla każdej branży: jeden w jednej kolumnie (pod ATS) i jeden w dwóch.
(() => {
const { S, tint, mix, tall, two, strip, person } = CV, STD = ['summary', 'exp', 'edu', 'skills', 'langs', 'certs', 'projects', 'hobby'], SIDE = ['skills', 'langs', 'certs', 'hobby'];
const one = { ats: true, order: ['summary', 'exp', 'edu', 'skills', 'certs', 'langs', 'projects', 'hobby'] }, duo = { ats: false, order: STD, side: SIDE, levels: true };
// Treść pod nagłówkiem: jedna kolumna albo dwie, z panelem po lewej lub prawej.
const single = (c, y, x = c.t.margin, w = c.full, o) => { const col = c.column(x, w, o); c.all.forEach(col.section); col.rodo(); return [c.flow(col, y)]; };
const pair = (c, y, { sw = 168, gap = 30, left = false, main: mo, bar: bo, contact = true, barY = y }) => {
  const m = c.t.margin, main = c.column(left ? m + sw + gap : m, c.full - sw - gap, mo), bar = c.column(left ? m : c.PAGE.w - m - sw, sw, bo); if (contact) bar.contact(); two(c, main, bar); return [c.flow(main, y), c.flow(bar, barY)];
};
const each = (c, fn) => { for (let i = 0; i < c.pages.length; i++) fn(c.page(i), i); };
const arc = (x, y, r, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
const under = (w, lw, color) => h => [S.line(h.x, h.y + h.h + 3, h.x + w, h.y + h.h + 3, color || h.ink, lw)];

const T = {
  dietetyka2: { ...duo, trade: 'Dietetyka', name: 'Cytrus', note: 'Plaster pomarańczy w rogu i dużo światła.', ink: '#d9731a', font: 'Nunito', margin: 44, k: 1.03, gap: 1.14, headSize: 1.26, tag: { fill: () => '#fdf0d5' },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), ph = !!cv.photo, R = ph ? 70 : 104, x = ph ? W - m - R : W - 58, y = ph ? 34 + R : 56, w = W - 2 * m - 150;
      p.shapes.push(S.circle(x, y, R, { fill: ink }), S.circle(x, y, R * .93, { fill: '#fff6e3' }));
      if (ph) c.picture(x - R * .84, y - R * .84, R * 1.68, 'round'); else for (let i = 0; i < 10; i++) { const a = i * 36 + 8; p.shapes.push(S.poly([...arc(x, y, R * .84, a + 3, a + 33), ...arc(x, y, R * .12, a + 24, a + 12, 1)], { fill: i % 2 ? '#f7a93b' : '#f9b95c' })); }
      const head = c.column(m, w); person(c, head, { size: b * 2.9, color: '#33302b' }, { size: b * 1.4, color: dark }, w); const y0 = Math.max(44, 88 - tall(head) / 2), end = Math.max(c.flow(head, y0).y, y + R) + 22; return pair(c, end, { left: true });
    } },
  dietetyka3: { ...one, trade: 'Dietetyka', name: 'Zielnik', note: 'Łodyga na marginesie, liść przy każdej sekcji.', ink: '#5a7d4f', font: 'Nunito', headFont: 'EBGaramond', margin: 48, k: 1.02, gap: 1.12, headSize: 1.62, right: true,
    headMark: h => { const x = h.x - 30, y = h.y + h.h * .8; return [S.leaf(x, y, 23, -38, 6.5, { fill: h.ink }), S.leaf(x, y + 5, 19, -146, 5.5, { fill: tint(h.ink, .42) })]; },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, x = m + 30, w = W - m - x, size = 96, off = cv.photo ? size + 22 : 0, head = c.column(x, w - off);
      person(c, head, { size: b * 3.2, color: dark, lead: 1.26 }, { size: b * 1.35 }, w - off); c.contactLine(head, { color: '#4a4f48' }); if (cv.photo) c.picture(W - m - size, 40, size, 'round');
      const end = Math.max(c.flow(head, 40).y, off ? 40 + size : 0) + 10, r = single(c, end, x, w), e = r[0]; each(c, (p, i) => { const to = i < e.n ? PAGE.h : Math.min(PAGE.h, e.y); if (i <= e.n) p.shapes.unshift(S.line(m, i ? 0 : 52, m, to, ink, 1.3)); });
      const p = c.page(0); p.shapes.push(S.leaf(m, 54, 24, -90, 6.5, { fill: ink }), S.leaf(m, 66, 21, -34, 6, { fill: tint(ink, .42) }), S.leaf(m, 66, 21, -146, 6, { fill: ink })); return r;
    } },

  medycyna2: { ...duo, trade: 'Medycyna', name: 'Klinika', note: 'Stetoskop w nagłówku, granat i mięta.', ink: '#24406e', font: 'Manrope', margin: 42, k: .98, gap: 1.16, headSize: 1.22, side: ['certs', 'skills', 'langs', 'hobby'], tag: { fill: () => '#ffffff', r: 4 },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), mint = '#74c9b6', w = W - 2 * m - 160, head = c.column(m, w); person(c, head, { size: b * 2.9, color: dark }, { size: b * 1.4, color: '#3f7f72' }, w); const end = Math.max(150, c.flow(head, Math.max(40, 82 - tall(head) / 2)).y + 22);
      if (cv.photo) { p.shapes.push(S.circle(W - m - 54, 82, 59, { fill: mint })); c.picture(W - m - 108, 28, 108, 'round'); }
      else { const x = W - m - 104, o = { stroke: ink, lw: 3.6 }; p.shapes.push(S.path([['M', x - 26, 0], ['C', x - 26, 44, x - 14, 62, x, 62], ['C', x + 14, 62, x + 26, 44, x + 26, 0]], o), S.path([['M', x, 62], ['C', x, 132, x + 66, 134, x + 70, 86]], o), S.circle(x + 72, 66, 20, { fill: mint, stroke: ink, lw: 3.6 }), S.circle(x + 72, 66, 9, { fill: '#ffffff' }), S.rect(x - 4, 56, 8, 12, { fill: ink })); }
      const sw = 186, bar = c.column(m, sw - 32), main = c.column(m + sw + 6, W - 2 * m - sw - 6); bar.contact(); two(c, main, bar); const r = [c.flow(main, end + 14), c.flow(bar, end + 14)];
      each(c, (q, i) => q.shapes.unshift(i ? S.rect(0, 0, m + sw - 18, PAGE.h, { fill: '#e6f4f0' }) : S.path([['M', 0, end - 8], ['L', m + sw - 38, end - 8], ['C', m + sw - 26, end - 8, m + sw - 18, end, m + sw - 18, end + 12], ['L', m + sw - 18, PAGE.h], ['L', 0, PAGE.h], ['Z']], { fill: '#e6f4f0' }))); return r;
    } },
  medycyna3: { ...one, trade: 'Medycyna', name: 'Przychodnia', note: 'Jasny nagłówek z krzyżem i daty w osobnej kolumnie.', ink: '#2b72c4', font: 'Carlito', margin: 48, k: 1.08, gap: 1.12, order: ['summary', 'exp', 'certs', 'skills', 'edu', 'langs', 'projects', 'hobby'], entry: 'left', labelMin: 112, headSize: 1.28, headIndent: .95, headMark: h => [S.round(h.x, h.y + h.size * .12, 4, h.size, 2, { fill: h.ink })],
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 92, w = c.full - size - 24, head = c.column(m, w); person(c, head, { size: b * 2.6, color: dark }, { size: b * 1.35 }, w);
      c.flow(head, 44); const y = 44, k = tall(head), sh = strip(c, m, y + k + 8, w, '#2b3440', b, ink), h = Math.max(k + 8 + sh, size); p.shapes.unshift(S.round(24, 24, W - 48, h + 38, 14, { fill: tint(ink, .89) }));
      const x = W - m - size, cy = 24 + (h + 38) / 2; if (cv.photo) c.picture(x, cy - size / 2, size, 'round'); else { const r = size / 2, a = 11; p.shapes.push(S.circle(x + r, cy, r, { fill: '#ffffff' }), S.round(x + r - a, cy - 28, 2 * a, 56, 4, { fill: ink }), S.round(x + r - 28, cy - a, 56, 2 * a, 4, { fill: ink })); }
      return single(c, h + 82);
    } },

  prawo2: { ...duo, trade: 'Prawo', name: 'Kancelaria', note: 'Waga nad nazwiskiem, granat i stare złoto.', ink: '#1f3355', font: 'Manrope', headFont: 'PlayfairDisplay', margin: 46, k: .96, gap: 1.2, headSize: 1.36, levels: false, headLast: true, headGap: .62, headMark: under(24, 1.4, '#b08d4a'),
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), gold = '#b08d4a', x = W / 2, size = 88; let y = 92;
      if (cv.photo) { p.shapes.push(S.circle(x, 34 + size / 2, size / 2 + 4, { stroke: gold, lw: 1.2 })); c.picture(x - size / 2, 34, size, 'round'); y = 34 + size + 12; }
      else { const o = { fill: gold }; p.shapes.push(S.line(x, 36, x, 80, gold, 2), S.line(x - 30, 44, x + 30, 44, gold, 2), S.circle(x, 36, 3.4, o), S.round(x - 13, 79, 26, 3.4, 1.6, o)); for (const s of [-1, 1]) { const a = x + s * 30; p.shapes.push(S.line(a, 44, a - 10, 64, gold, 1), S.line(a, 44, a + 10, 64, gold, 1), S.path([['M', a - 12, 64], ['C', a - 9, 73, a + 9, 73, a + 12, 64], ['Z']], o)); } }
      const head = c.column(m, c.full); person(c, head, { size: b * 3.2, color: dark, center: true }, { size: b * 1.35, color: '#6d5a33', center: true }, c.full); const end = c.flow(head, y).y + 12; p.shapes.push(S.line(m, end, W - m, end, gold, 1.4), S.line(m, end + 3.4, W - m, end + 3.4, gold, .5));
      const sw = 164, gap = 36, r = pair(c, end + 22, { sw, gap, left: true, bar: { icon: gold } }), at = m + sw + gap / 2; each(c, (q, i) => { const to = Math.max(...r.map(e => i < e.n ? c.bottom : i === e.n ? e.y : 0)); q.shapes.push(S.line(at, i ? c.top : end + 24, at, to, '#d8d2c4', .7)); }); return r;
    } },
  prawo3: { ...one, trade: 'Prawo', name: 'Dyplom', note: 'Klasyczny dokument z rozetą i cienkimi liniami.', ink: '#7c2432', font: 'EBGaramond', margin: 58, k: 1.16, gap: 1.05, headSize: 1.24, right: true, rule: true, order: ['summary', 'exp', 'edu', 'certs', 'langs', 'skills', 'projects', 'hobby'],
    draw(c) {
      const { t, base: b, ink, cv, PAGE } = c, m = t.margin, W = PAGE.w, H = PAGE.h, p = c.page(0), size = 92, w = c.full - size - 24, head = c.column(m, w); person(c, head, { size: b * 2.8, color: '#1d1b1a', style: 'normal' }, { size: b * 1.35, color: c.dark }, w); c.contactLine(head, { color: '#3d3936' });
      const y = 52, end = Math.max(c.flow(head, y).y, y + size) + 6, x = W - m - size / 2, cy = y + 38; if (cv.photo) c.picture(W - m - size, y - 6, size);
      else { p.shapes.push(S.poly([[x - 20, cy + 20], [x - 3, cy + 26], [x - 11, cy + 66], [x - 19, cy + 57], [x - 30, cy + 61]], { fill: mix(ink, '#000000', .25) }), S.poly([[x + 20, cy + 20], [x + 3, cy + 26], [x + 11, cy + 66], [x + 19, cy + 57], [x + 30, cy + 61]], { fill: mix(ink, '#000000', .12) }));
        p.shapes.push(S.poly(Array.from({ length: 56 }, (_, i) => { const a = i * Math.PI / 28, r = i % 2 ? 33.5 : 37; return [x + Math.cos(a) * r, cy + Math.sin(a) * r]; }), { fill: ink }), S.circle(x, cy, 27, { stroke: tint(ink, .55), lw: 1.1 }), S.poly(Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, r = i % 2 ? 6 : 15; return [x + Math.cos(a) * r, cy + Math.sin(a) * r]; }), { fill: tint(ink, .7) })); }
      const r = single(c, end + 4); each(c, q => q.shapes.unshift(S.line(m, 28, W - m, 28, ink, 2), S.line(m, 31.500, W - m, 31.500, ink, .5), S.line(m, H - 28, W - m, H - 28, ink, .5))); return r;
    } },

  marketing2: { ...duo, trade: 'Marketing', name: 'Wykres', note: 'Rosnące słupki w nagłówku i świeże kolory.', ink: '#0d7f7c', font: 'Manrope', margin: 42, k: .98, gap: 1.18, headSize: 1.28, tag: { fill: () => '#fff1c9', r: 4 },
    draw(c) {
      const { t, base: b, ink, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 104, w = c.full - 200, head = c.column(m, w); person(c, head, { size: b * 3.1, color: '#1b2430' }, { size: b * 1.45, color: c.dark }, w); const k = tall(head), y = Math.max(140, 48 + k + 14); c.flow(head, y - 14 - k);
      const col = ['#ffc43d', '#ef476f', ink], hs = cv.photo ? [34, 58, 48] : [30, 52, 44, 70, 86, 108], x0 = cv.photo ? W - m - size - 14 - 3 * 25 : W - m - 6 * 30 + 6, bw = cv.photo ? 19 : 24, step = cv.photo ? 25 : 30;
      hs.forEach((h, i) => p.shapes.push(S.path([['M', x0 + i * step, y], ['L', x0 + i * step, y - h + 4], ['C', x0 + i * step, y - h + 1.6, x0 + i * step + 1.6, y - h, x0 + i * step + 4, y - h], ['L', x0 + i * step + bw - 4, y - h], ['C', x0 + i * step + bw - 1.6, y - h, x0 + i * step + bw, y - h + 1.6, x0 + i * step + bw, y - h + 4], ['L', x0 + i * step + bw, y], ['Z']], { fill: col[i % 3] })));
      if (cv.photo) c.picture(W - m - size, y - size - 8, size); p.shapes.push(S.line(m, y, W - m, y, '#1b2430', 1.6)); return pair(c, y + 24, { sw: 170, bar: { bar: '#ef476f' } });
    } },
  marketing3: { ...one, trade: 'Marketing', name: 'Kampania', note: 'Dymki rozmowy, fiolet i proste, duże pismo.', ink: '#6a35d4', font: 'Manrope', margin: 48, k: 1, gap: 1.22, headSize: 1.32, right: true, headIndent: 1.15, headMark: h => [S.circle(h.x + 3.6, h.y + h.size * .66, 3.6, { fill: '#ffb930' })],
    draw(c) {
      const { t, base: b, ink, over, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 104, w = c.full - 156, head = c.column(m, w); person(c, head, { size: b * 3.2, color: dark, lead: 1.28 }, { size: b * 1.45, color: '#33363f' }, w);
      const y = 46, end = c.flow(head, y).y; if (cv.photo) { p.shapes.push(S.round(W - m - size - 9, y - 9, size, size, 14, { fill: '#ffb930' })); c.picture(W - m - size, y, size); }
      else { const x = W - m - 116, a = y - 8; p.shapes.push(S.round(x + 46, a + 44, 70, 44, 12, { fill: '#ffb930' }), S.poly([[x + 90, a + 84], [x + 106, a + 84], [x + 108, a + 102]], { fill: '#ffb930' }), S.round(x, a, 88, 58, 14, { fill: ink }), S.poly([[x + 14, a + 54], [x + 34, a + 54], [x + 14, a + 76]], { fill: ink }), ...[24, 44, 64].map(d => S.circle(x + d, a + 29, 5, { fill: over }))); }
      const sy = Math.max(end, cv.photo ? y + size : y + 98) + 12, sh = strip(c, m, sy, c.full, '#33363f', b, dark); p.shapes.push(S.line(m, sy - 9, W - m, sy - 9, tint(ink, .7), 1)); return single(c, sy + sh + 16);
    } },

  logistyka2: { ...duo, trade: 'Logistyka', name: 'Kontener', note: 'Nagłówek jak ściana kontenera, z białą tabliczką.', ink: '#b5472b', font: 'Carlito', headFont: 'Oswald', margin: 40, k: 1.08, gap: 1.12, caps: true, headSize: 1.26, tag: { stroke: i => tint(i, .5), r: 2 },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 100, w = c.full - 2 * 22 - (cv.photo ? size + 26 : 96), head = c.column(m + 22, w); person(c, head, { size: b * 2.9, color: '#22262b', up: true, lead: 1.28 }, { size: b * 1.45, color: dark }, w);
      const k = tall(head), ph = Math.max(k + 28, cv.photo ? size : 78), h = ph + 56; p.shapes.push(S.rect(0, 0, W, h, { fill: ink })); for (let x = 3; x < W; x += 18) p.shapes.push(S.rect(x, 9, 8, h - 18, { fill: mix(ink, '#000000', .13) }), S.rect(x + 8, 9, 1.6, h - 18, { fill: mix(ink, '#ffffff', .16) }));
      p.shapes.push(S.rect(0, 0, W, 6, { fill: mix(ink, '#000000', .28) }), S.rect(0, h - 6, W, 6, { fill: mix(ink, '#000000', .28) }), S.rect(m, 28, w + 44, ph, { fill: '#ffffff' })); c.flow(head, 28 + (ph - k) / 2);
      if (cv.photo) { p.shapes.push(S.rect(W - m - size - 4, 24 + (ph - size) / 2, size + 8, size + 8, { fill: '#ffffff' })); c.picture(W - m - size, 28 + (ph - size) / 2, size, 'square'); }
      else for (const x of [W - m - 58, W - m - 22]) { const o = { fill: '#f1ece6' }; p.shapes.push(S.rect(x, 9, 4, h - 18, o), S.rect(x - 5, 26, 14, 5, o), S.rect(x - 5, h - 31, 14, 5, o), S.rect(x - 13, h / 2 - 2, 19, 4.5, o)); }
      return pair(c, h + 22, { sw: 166, left: true });
    } },
  logistyka3: { ...one, trade: 'Logistyka', name: 'List przewozowy', note: 'Uporządkowany formularz z kodem kreskowym.', ink: '#1d6350', font: 'Carlito', margin: 44, k: 1.01, gap: .9, order: ['summary', 'exp', 'skills', 'certs', 'edu', 'langs', 'projects', 'hobby'], entry: 'left', labelMin: 112, headSize: 1.18, headIndent: .7, headGap: .5, headMark: h => [S.rect(h.x, h.y - 1, h.w, h.h + 1, { fill: tint(h.ink, .87) }), S.rect(h.x, h.y - 1, 3, h.h + 1, { fill: h.ink })],
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), bw = 128, size = 92, w = c.full - bw - 28, head = c.column(m + 14, w); person(c, head, { size: b * 2.6, color: '#1b211f' }, { size: b * 1.35, color: dark }, w);
      const k = tall(head), h = Math.max(k + 24, cv.photo ? size + 16 : 82), y = 36, sy = y + h + 9; c.flow(head, y + (h - k) / 2); const sh = strip(c, m + 14, sy, c.full - 28, '#222a28', b, ink), H = h + (sh ? sh + 12 : 0), x = W - m - bw;
      if (cv.photo) c.picture(x + (bw - size) / 2, y + (h - size) / 2, size, 'square'); else { let a = x + 14; for (const [i, s] of [...'31121132113211213112213112'].entries()) { const d = s * 1.23 * 1.95; if (!(i % 2)) p.shapes.push(S.rect(a, y + 14, d, h - 28, { fill: '#1b211f' })); a += d; if (a > x + bw - 14) break; } }
      p.shapes.push(S.rect(m, y, c.full, H, { stroke: ink, lw: 1.3 }), S.line(x, y, x, y + h, ink, .8)); if (sh) p.shapes.push(S.line(m, y + h, W - m, y + h, ink, .8)); return single(c, y + H + 18);
    } },

  it2: { ...duo, trade: 'IT', name: 'Układ scalony', note: 'Ścieżki obwodu w nagłówku, spokojny niebieski.', ink: '#1d61b8', font: 'Manrope', margin: 44, k: .98, gap: 1.16, order: ['summary', 'exp', 'projects', 'edu', 'skills', 'langs', 'certs', 'hobby'], headSize: 1.24, tag: { fill: i => tint(i, .89), r: 3 },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = cv.photo ? 96 : 60, x = W - m - size - (cv.photo ? 12 : 34), y = cv.photo ? 34 : 46, w = x - m - 60, soft = tint(ink, .45), g = size / 5;
      const wire = (pts, col) => { p.shapes.push(S.path(pts.map((q, i) => [i ? 'L' : 'M', ...q]), { stroke: col, lw: 1.5 })); const e = pts.at(-1); if (e[0] < W && e[1] > 0) p.shapes.push(S.circle(...e, 3, { fill: '#ffffff', stroke: col, lw: 1.5 })); };
      for (let i = 0; i < 4; i++) { const d = g * (i + 1), col = i % 2 ? soft : ink; wire([[x + d, y], [x + d, 0]], col); wire([[x + size, y + d], [W, y + d]], col); wire([[x, y + d], [x - 12 - i * 4, y + d], [x - 26 - i * 4, y + d + (i < 2 ? -14 : 14)], [x - 40 - (i % 2) * 8, y + d + (i < 2 ? -14 : 14)]], col); wire([[x + d, y + size], [x + d, y + size + 10 + (i % 2 ? 6 : 0)], [x + d + (i < 2 ? -9 : 9), y + size + 19 + (i % 2 ? 6 : 0)]], col); }
      p.shapes.push(S.round(x - 5, y - 5, size + 10, size + 10, 6, { fill: ink })); if (cv.photo) c.picture(x, y, size, 'square'); else p.shapes.push(S.round(x + 9, y + 9, size - 18, size - 18, 3, { stroke: tint(ink, .6), lw: 1.4 }), S.circle(x + 18, y + 18, 2.6, { fill: '#ffffff' }));
      const head = c.column(m, w); person(c, head, { size: b * 2.9, color: '#17212e' }, { size: b * 1.4, color: dark }, w); const end = Math.max(c.flow(head, Math.max(40, y + size / 2 - tall(head) / 2)).y, y + size + 28) + 16; return pair(c, end, { sw: 168 });
    } },
  it3: { ...one, trade: 'IT', name: 'Edytor', note: 'Jasne okno edytora kodu z zakładką i marginesem.', ink: '#7440c4', font: 'Carlito', headFont: 'JetBrainsMono', margin: 48, k: 1.05, gap: 1.02, order: ['summary', 'skills', 'exp', 'projects', 'edu', 'certs', 'langs', 'hobby'], entry: 'left', labelMin: 112, headSize: 1.12, headIndent: 1.15, headMark: h => { const s = h.size * .3, y = h.y + h.size * .68, x = h.x + 1; return [S.path([['M', x, y - s], ['L', x + s, y], ['L', x, y + s]], { stroke: h.ink, lw: 1.9 })]; },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, H = PAGE.h, x = m + 14, w = W - m - x + 6, p = c.page(0), size = 88, off = cv.photo ? size + 22 : 0, head = c.column(x, w - off);
      p.shapes.push(S.rect(0, 0, W, 30, { fill: '#ebe9f1' }), S.path([['M', 74, 30], ['L', 74, 13], ['C', 74, 10, 76, 8, 79, 8], ['L', 183, 8], ['C', 186, 8, 188, 10, 188, 13], ['L', 188, 30], ['Z']], { fill: '#ffffff' }), S.rect(88, 17.500, 62, 4, { fill: '#cfcbdb' }), S.line(172, 16, 178, 22, '#a7a2b8', 1.2), S.line(178, 16, 172, 22, '#a7a2b8', 1.2), S.rect(79, 7, 104, 2, { fill: ink })); ['#ff6058', '#ffbd2e', '#28c941'].forEach((f, i) => p.shapes.push(S.circle(20 + i * 15, 15, 4.5, { fill: f })));
      person(c, head, { size: b * 2.4, color: '#211c2e' }, { size: b * 1.35, color: dark }, w - off); const y = c.flow(head, 52).y + 6, sh = strip(c, x, y, w - off, '#38344a', b, ink); if (cv.photo) c.picture(x + w - size, 50, size); const r = single(c, Math.max(y + sh, off ? 50 + size : 0) + 16, x, w);
      each(c, (q, i) => { q.shapes.unshift(S.rect(0, i ? 0 : 30, 34, H, { fill: '#f6f5f9' })); for (let g = i ? 20 : 48; g < H - 10; g += 15) q.shapes.push(S.line(g % 2 ? 17 : 15, g, 24, g, '#cdc8d9', 1.5)); }); return r;
    } },

  budownictwo2: { ...duo, trade: 'Budownictwo', name: 'Cegła', note: 'Fragment ceglanego muru i mocne nagłówki.', ink: '#a8482f', font: 'Carlito', headFont: 'Oswald', margin: 42, k: 1.08, gap: 1.12, caps: true, headSize: 1.28, tag: { fill: () => '#f1ebe6', r: 2 },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 104, rows = 8, bw = 36, bh = 15, w = c.full - 190, shade = [0, .14, .06, .22, .1, .3, .03], head = c.column(m, w);
      for (let r = 0; r < rows; r++) { const n = [7, 6.5, 6, 5.5, 4, 3.5, 2, 1.500][r]; for (let i = 0; i < Math.ceil(n); i++) { const x = W - (i + 1) * bw + (n % 1 ? bw / 2 : 0); p.shapes.push(S.rect(x + 1, r * bh + 1, bw - 2, bh - 2, { fill: mix(ink, (r + i) % 4 ? '#ffffff' : '#000000', shade[(r * 3 + i * 2) % 7]) })); } }
      if (cv.photo) { p.shapes.push(S.rect(W - m - size - 5, 23, size + 10, size + 10, { fill: '#ffffff' })); c.picture(W - m - size, 28, size, 'square'); }
      person(c, head, { size: b * 3.1, color: '#2a2422', up: true, lead: 1.26 }, { size: b * 1.45, color: dark }, w); const end = Math.max(c.flow(head, Math.max(38, 78 - tall(head) / 2)).y + 22, 146); return pair(c, end, { sw: 164 });
    } },
  budownictwo3: { ...one, trade: 'Budownictwo', name: 'Plac budowy', note: 'Panorama z dźwigiem pod nazwiskiem.', ink: '#34566f', font: 'Carlito', margin: 48, k: 1.08, gap: .98, order: ['summary', 'exp', 'certs', 'skills', 'edu', 'projects', 'langs', 'hobby'], headSize: 1.28, right: true, headGap: .66, headLast: true, headMark: under(28, 2),
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 92, off = cv.photo ? size + 22 : 0, w = c.full - off, head = c.column(m, w), amber = '#e39b0b'; person(c, head, { size: b * 2.8, color: dark }, { size: b * 1.4, color: '#3b4349' }, w);
      const k = c.flow(head, 36).y + 5, sh = strip(c, m, k, w, '#2f363b', b, ink); if (cv.photo) c.picture(W - m - size, 34, size); const y = Math.max(k + sh, off ? 34 + size : 0) + 84;
      let x = 0; [[46, 34], [30, 50], [54, 26], [38, 58], [26, 40], [60, 30], [34, 46], [50, 22], [40, 36], [66, 14], [44, 32], [30, 52], [52, 28], [40, 42]].forEach(([bw, h], i) => { if (x > W) return; const f = tint(ink, [.72, .6, .82, .5, .76][i % 5]); p.shapes.push(S.rect(x, y - h, bw - 2, h, { fill: f })); if (i !== 9) for (let wx = x + 7; wx < x + bw - 10; wx += 11) for (let wy = y - h + 7; wy < y - 8; wy += 11) p.shapes.push(S.rect(wx, wy, 5, 5, { fill: '#ffffff' })); x += bw; });
      const cx = 411, top = y - 66; p.shapes.push(S.line(cx - 4, y, cx - 4, top, amber, 1.5), S.line(cx + 4, y, cx + 4, top, amber, 1.5)); for (let g = y; g > top + 8; g -= 9) p.shapes.push(S.line(cx - 4, g, cx + 4, g - 9, amber, 1)); p.shapes.push(S.line(cx - 30, top, cx + 92, top, amber, 2.4), S.line(cx, top - 13, cx + 84, top, amber, 1), S.line(cx, top - 13, cx - 28, top, amber, 1), S.line(cx, top - 13, cx, top, amber, 1.6), S.rect(cx - 31, top, 13, 9, { fill: amber }), S.line(cx + 66, top, cx + 66, top + 25, '#5b646b', .9), S.rect(cx + 58, top + 25, 16, 6, { fill: ink }));
      p.shapes.push(S.line(0, y, W, y, ink, 2)); return single(c, y + 22);
    } },

  gastronomia2: { ...duo, trade: 'Gastronomia', name: 'Bistro', note: 'Markiza w pasy nad nazwiskiem.', ink: '#b2362f', font: 'Nunito', headFont: 'PlayfairDisplay', margin: 44, k: 1.02, gap: 1.14, headSize: 1.36, tag: { fill: () => '#f7ece2' },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), n = 20, s = W / n, h = 40, r = s / 2, size = 104, off = cv.photo ? size + 24 : 0, w = c.full - off, head = c.column(m, w);
      for (let i = 0; i < n; i++) { const x = i * s, f = i % 2 ? '#f7ece2' : ink; p.shapes.push(S.path([['M', x, 0], ['L', x + s, 0], ['L', x + s, h], ['C', x + s, h + r * 1.32, x, h + r * 1.32, x, h], ['Z']], { fill: f })); } p.shapes.push(S.rect(0, h - 3, W, 1.4, { fill: mix(ink, '#000000', .35) }));
      const o = { center: !cv.photo }; person(c, head, { size: b * 3.3, color: '#2e2320', ...o }, { size: b * 1.4, color: dark, ...o }, w); if (cv.photo) c.picture(W - m - size, 74, size, 'round'); const k = tall(head), end = Math.max(c.flow(head, off ? 74 + Math.max(0, size - k) / 2 : 78).y, off ? 74 + size : 0) + 12;
      const x = W / 2; p.shapes.push(S.line(m, end, x - 16, end, '#d9c7b8', .9), S.line(x + 16, end, W - m, end, '#d9c7b8', .9), S.leaf(x, end, 11, -150, 3, { fill: ink }), S.leaf(x, end, 11, -30, 3, { fill: ink }), S.leaf(x, end + 1, 11, -90, 3, { fill: ink })); return pair(c, end + 18, { sw: 164 });
    } },
  gastronomia3: { ...one, trade: 'Gastronomia', name: 'Kawiarnia', note: 'Filiżanka kawy, ciepły brąz i spokojny układ.', ink: '#7a4f33', font: 'Nunito', headFont: 'PlayfairDisplay', margin: 48, k: 1.02, gap: 1.12, headSize: 1.4, headIndent: 1.45, right: true, headMark: h => { const x = h.x + 5.500, y = h.y + h.size * .68; return [S.leaf(x - 5.500, y + 4, 13.500, -36, 6.4, { fill: h.ink }), S.path([['M', x - 4, y + 3], ['C', x + 1, y + 2, x - 1, y - 2, x + 4.500, y - 3]], { stroke: '#ffffff', lw: .9 })]; },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), size = 100, w = c.full - 130, head = c.column(m, w); person(c, head, { size: b * 3, color: '#38261b' }, { size: b * 1.4, color: dark }, w); c.flow(head, 38); const k = tall(head), y = 38, sh = strip(c, m, y + k + 8, w, '#4a382d', b, ink), h = Math.max(y + k + 8 + sh, y + 92) + 18; p.shapes.unshift(S.rect(0, 0, W, h, { fill: '#f5ebdf' }));
      if (cv.photo) c.picture(W - m - size, (h - size) / 2, size, 'round');
      else { const x = W - m - 92, a = h / 2 - 4, o = { stroke: ink, lw: 4 }; p.shapes.push(S.circle(x + 70, a + 14, 12, o), S.path([['M', x, a - 4], ['L', x + 70, a - 4], ['C', x + 70, a + 28, x + 56, a + 40, x + 35, a + 40], ['C', x + 14, a + 40, x, a + 28, x, a - 4], ['Z']], { fill: ink }), S.round(x - 12, a + 44, 94, 5, 2.5, { fill: ink }), ...[18, 35, 52].map(d => S.path([['M', x + d, a - 12], ['C', x + d - 7, a - 20, x + d + 7, a - 26, x + d, a - 35]], { stroke: '#c89b72', lw: 2.2 }))); }
      return single(c, h + 18);
    } }
};
for (const [id, t] of Object.entries(T)) t.sample = CV.TPL[id.slice(0, -1)].sample;
CV.add(T);
})();
