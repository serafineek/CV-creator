// Szablony dwukolumnowe z mocniejszą grafiką. Zbudowane tak samo jak branżowe: `draw` rysuje nagłówek i rozkłada kolumny.
(() => {
const { S, tint, mix, tall, two } = CV, SIDE = ['skills', 'langs', 'certs', 'hobby'], STD = ['summary', 'exp', 'edu', 'skills', 'langs', 'certs', 'projects', 'hobby'];
const initials = c => CV.clean(c.cv.name).split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
// Zdjęcie w kole, a bez zdjęcia inicjały.
const badge = (c, x, y, size, o) => {
  const p = c.page(0), r = size / 2; if (o.ring) p.shapes.push(S.circle(x + r, y + r, r + 5, { stroke: o.ring, lw: 1 }));
  if (c.cv.photo) return c.picture(x, y, size, 'round');
  const s = initials(c), fs = size * .36, f = c.t.headFont; p.shapes.push(S.circle(x + r, y + r, r, { fill: o.fill })); if (s) c.late.push({ s, x: x + r - c.width(s, fs, 'bold', f) / 2, y: y + r + fs * .35, size: fs, style: 'bold', color: o.color, sec: 'who', ref: 'name', font: c.face(s, f) });
};
const person = (c, col, name, role, W, f = c.t.headFont) => { col.text(name.up ? String(c.cv.name || '').toUpperCase() : c.cv.name, { ref: 'name', style: 'bold', lead: 1.24, font: f, ...name, size: c.nameSize(name.up ? String(c.cv.name || '').toUpperCase() : c.cv.name, name.size, W, f) }); col.text(c.cv.role, { ref: 'role', lead: 1.6, ...role }); };
const JOBS = {
  a: { role: 'Koordynatorka projektów', city: 'Warszawa', summary: 'Prowadzę projekty od pomysłu do odbioru. Od 6 lat pilnuję terminów, budżetu i tego, żeby każdy w zespole wiedział, co ma do zrobienia.', exp: [['Koordynatorka projektów', 'Firma Przykład Sp. z o.o.', 'Warszawa', '03.2021', '', 'Prowadzę równolegle 5 projektów o budżecie do 800 tys. zł\nSkróciłam średni czas realizacji o 22%\nKoordynuję pracę 9 osób i 3 dostawców'], ['Specjalistka ds. administracji', 'Biuro Wzorcowe', 'Warszawa', '07.2018', '02.2021', 'Obsługiwałam umowy i faktury 40 kontrahentów\nWprowadziłam elektroniczny obieg dokumentów'], ['Asystentka biura', 'Spółka Wzór i Syn', 'Warszawa', '02.2016', '06.2018', 'Prowadziłam kalendarz zarządu i organizowałam wyjazdy\nObsługiwałam sekretariat i korespondencję']], edu: [['Zarządzanie, studia magisterskie', 'Uniwersytet Warszawski', 'Warszawa', '10.2013', '06.2018']], skills: 'Harmonogramy, Budżetowanie, MS Project, Jira, Excel, Negocjacje', langs: 'Angielski: C1\nFrancuski: B1', certs: 'PRINCE2 Foundation, 2022\nAgile PM, 2023', projects: [{ title: 'Przeprowadzka biura na 120 osób', url: '', desc: 'Zamknęłam projekt 2 tygodnie przed terminem' }], hobby: 'Joga, podróże koleją, ceramika' },
  b: { role: 'Doradca klienta', city: 'Katowice', summary: 'Doradca z 5-letnim doświadczeniem w sprzedaży i obsłudze klienta. Słucham, zanim zaproponuję, i dbam o klienta także po podpisaniu umowy.', exp: [['Doradca klienta biznesowego', 'Firma Przykład S.A.', 'Katowice', '04.2022', '', 'Opiekuję się 85 firmami w regionie\nRealizuję plan sprzedaży średnio w 112%\nSzkolę nowych doradców, dotąd 6 osób'], ['Sprzedawca', 'Salon Wzorcowy', 'Gliwice', '09.2019', '03.2022', 'Obsługiwałem 50 klientów dziennie\nPrzyjmowałem reklamacje i prowadziłem kasę'], ['Konsultant infolinii', 'Centrum Obsługi Wzór', 'Katowice', '07.2017', '08.2019', 'Odbierałem 70 połączeń dziennie\nUtrzymywałem ocenę rozmów na poziomie 4,8 z 5']], edu: [['Ekonomia, licencjat', 'Uniwersytet Ekonomiczny', 'Katowice', '10.2016', '06.2019']], skills: 'Sprzedaż B2B, CRM, Negocjacje, Prezentacje, Excel, Reklamacje', langs: 'Angielski: B2\nNiemiecki: B1', certs: 'Techniki sprzedaży, 2023\nPrawo jazdy kat. B', projects: [{ title: 'Program poleceń dla firm', url: '', desc: '34 nowych klientów w pierwszym roku' }], hobby: 'Siatkówka, gotowanie, planszówki' },
  c: { role: 'Projektantka graficzna', city: 'Poznań', links: 'behance.net/imie-nazwisko', summary: 'Projektuję identyfikacje, opakowania i strony. Od 7 lat pomagam markom mówić jednym głosem, od logo po ostatni baner.', exp: [['Projektantka graficzna', 'Studio Przykład', 'Poznań', '02.2021', '', 'Zaprojektowałam 18 identyfikacji wizualnych\nPrzygotowuję pliki do druku i do sieci\nProwadzę klientów od briefu do wdrożenia'], ['Młodsza graficzka', 'Agencja Wzorcowa', 'Poznań', '08.2017', '01.2021', 'Tworzyłam kampanie dla 12 marek\nZbudowałam bibliotekę szablonów dla zespołu'], ['Stażystka w dziale kreacji', 'Drukarnia Wzór', 'Poznań', '03.2016', '07.2017', 'Składałam ulotki, katalogi i plakaty\nSprawdzałam kolory przed drukiem']], edu: [['Projektowanie graficzne, licencjat', 'Uniwersytet Artystyczny', 'Poznań', '10.2014', '06.2017']], skills: 'Figma, Illustrator, Photoshop, InDesign, Typografia, Opakowania', langs: 'Angielski: C1\nHiszpański: A2', certs: 'UX Design, 2022\nTypografia, 2020', projects: [{ title: 'Identyfikacja festiwalu filmowego', url: '', desc: 'Plakat, program i oprawa w sieci' }], hobby: 'Linoryt, rower, kino' }
};
const base = { order: STD, side: SIDE, levels: true };

const T = {
  elegancki: { ...base, name: 'Elegancki', note: 'Beżowy panel, delikatne linie i klasyczny krój nagłówków.', ink: '#8a6a4b', font: 'Manrope', headFont: 'PlayfairDisplay', margin: 38, k: .97, gap: 1.2, headLast: true, headSize: 1.3, headGap: .62, tag: { stroke: i => tint(i, .45), r: 9 },
    headMark: h => [S.line(h.x, h.y + h.h + 1, h.x + 26, h.y + h.h + 1, h.ink, 1.3)],
    draw(c) {
      const { t, base: b, ink, dark, PAGE } = c, sw = 196, pad = 28, size = 118, m = t.margin, x = sw + 32, w = PAGE.w - x - m; badge(c, (sw - size) / 2, 48, size, { ring: ink, fill: '#ffffff', color: dark });
      const bar = c.column(pad, sw - 2 * pad, { rest: tint(ink, .7) }), main = c.column(x, w), head = c.column(x, w); person(c, head, { size: b * 3, color: '#2b2521' }, { size: b * 1.35, color: dark }, w);
      const y = 48 + Math.max(0, (size - tall(head)) / 2), end = Math.max(c.flow(head, y).y, 48 + size) + 16; c.page(0).shapes.push(S.line(x, end, PAGE.w - m, end, tint(ink, .5), .8));
      bar.contact(); two(c, main, bar); const r = [c.flow(main, end + 16), c.flow(bar, end + 16)]; for (const p of c.pages) p.rects.unshift({ x: 0, y: 0, w: sw, h: PAGE.h, color: tint(ink, .87) }); return r;
    }, sample: JOBS.a },

  pastelowy: { ...base, name: 'Pastelowy', note: 'Białe karty na pastelowym tle i zaokrąglone pismo.', ink: '#c4577a', font: 'Nunito', margin: 40, k: 1, gap: 1.12, headSize: 1.26, tag: { fill: i => tint(i, .84) },
    draw(c) {
      const { base: b, ink, dark, PAGE } = c, o = 24, pad = 20, g = 14, sw = 192, size = 92, W = PAGE.w, card = (p, x, y, w, h) => p.shapes.unshift(S.round(x, y, w, h, 16, { fill: '#ffffff' }));
      const hx = o + pad + size + 20, hw = W - hx - o - pad, head = c.column(hx, hw); person(c, head, { size: b * 2.7, color: dark }, { size: b * 1.35 }, hw); const hh = Math.max(size, tall(head)) + 2 * pad; c.flow(head, o + (hh - tall(head)) / 2); badge(c, o + pad, o + (hh - size) / 2, size, { fill: tint(ink, .8), color: dark });
      const y = o + hh + g, bar = c.column(o + 18, sw - 36), mx = o + sw + g, main = c.column(mx + pad, W - o - mx - 2 * pad); bar.contact(); two(c, main, bar); const a = c.flow(main, y + 16), d = c.flow(bar, y + 16), n = c.pages.length;
      for (let i = 0; i < n; i++) { const p = c.page(i), top = i ? c.top - 14 : y, stop = e => i < e.n ? c.bottom + 12 : i === e.n ? e.y + 16 : 0; for (const [e, x, w] of [[a, mx, W - o - mx], [d, o, sw]]) { const h = (n === 1 ? Math.max(a.y, d.y) + 16 : stop(e)) - top; if (h > 0) card(p, x, top, w, h); } if (!i) card(p, o, o, W - 2 * o, hh); p.rects.unshift({ x: 0, y: 0, w: W, h: PAGE.h, color: tint(ink, .84) }); }
      return [a, d];
    }, sample: JOBS.c },

  nocny: { ...base, name: 'Nocny', note: 'Granatowy panel po prawej i złote akcenty.', ink: '#d8a23a', font: 'Manrope', headFont: 'Oswald', margin: 40, k: .98, gap: 1.18, caps: true, headLast: true, headSize: 1.32, headGap: .5, tag: { stroke: i => i, r: 2, color: '#f1ede4' },
    headMark: h => [S.rect(h.x, h.y + h.h + .5, 22, 2.2, { fill: h.ink })],
    draw(c) {
      const { t, base: b, ink, PAGE } = c, m = t.margin, sw = 206, night = '#1a2233', sx = PAGE.w - sw, size = 122, w = sx - m - 30, main = c.column(m, w, { head: night }), bar = c.column(sx + 26, sw - 52, { fg: '#f1ede4', dim: '#c9c6bf', head: ink, bar: ink, rest: '#3a4459' }), head = c.column(m, w);
      person(c, head, { size: b * 3.5, color: night, up: true, lead: 1.26 }, { size: b * 1.4, color: '#4a5162' }, w); const y = 46 + Math.max(0, (size - tall(head)) / 2), end = Math.max(c.flow(head, y).y, 46 + size) + 22; badge(c, sx + (sw - size) / 2, 46, size, { ring: ink, fill: '#2a3550', color: ink });
      bar.contact(); two(c, main, bar); const r = [c.flow(main, end), c.flow(bar, end)]; for (const p of c.pages) { p.rects.unshift({ x: sx, y: 0, w: sw, h: PAGE.h, color: night }); p.shapes.unshift(S.rect(sx, 0, 3, PAGE.h, { fill: ink })); } return r;
    }, sample: JOBS.b },

  gazeta: { ...base, name: 'Gazeta', note: 'Winieta jak w dzienniku, dwie szpalty i cienkie linie.', ink: '#1f1f1f', font: 'EBGaramond', headFont: 'PlayfairDisplay', margin: 42, k: 1.12, gap: 1.15, headSize: 1.28, titleFont: true, levels: false,
    headMark: h => [S.line(h.x, h.y - 3, h.x + h.w, h.y - 3, h.color, .7)],
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), full = c.full, size = 96, off = cv.photo ? size + 20 : 0, head = c.column(m + off, full - off);
      p.shapes.push(S.line(m, 34, W - m, 34, ink, 2.6), S.line(m, 38, W - m, 38, ink, .6)); person(c, head, { size: b * 4.1, color: dark, center: !off, lead: 1.14 }, { size: b * 1.45, center: !off, lead: 1.5 }, full - off);
      const end = Math.max(c.flow(head, 46).y, off ? 48 + size : 0) + 8; if (off) c.picture(m, 48, size); const items = [[cv.email, 'email'], [cv.phone, 'phone'], [cv.city, 'city'], ...c.links.map(l => [l, 'links'])].map(([v, k]) => [CV.clean(v), k]).filter(i => i[0]), line = c.column(m, full - 8);
      let y = end; if (items.length) { let s = b, sum = () => items.reduce((a, [v]) => a + c.width(v, s, 'normal'), 0); s = Math.max(b * .72, Math.min(b, b * (full - 14 * items.length) / sum())); const free = (full - 8 - sum()) / Math.max(1, items.length - 1); if (free > 6) { let x = m + 4; for (const [v, k] of items) { p.ops.push({ s: v, x, y: end + 5 + s, size: s, style: 'normal', color: '#222222', sec: 'who', ref: k, font: c.face(v, t.font) }); x += c.width(v, s, 'normal') + (items.length > 1 ? free : 0); } y = end + s + 14; } else { c.contactLine(line, { center: true }); y = c.flow(line, end + 5).y + 5; } }
      p.shapes.push(S.line(m, end, W - m, end, ink, .6), S.line(m, y, W - m, y, ink, .6), S.line(m, y + 3, W - m, y + 3, ink, 1.6));
      const sw = 158, gap = 30, main = c.column(m, full - sw - gap), bar = c.column(W - m - sw, sw); two(c, main, bar); const r = [c.flow(main, y + 20), c.flow(bar, y + 20)];
      c.pages.forEach((q, i) => { const from = i ? c.top : y + 17, to = Math.min(c.bottom, Math.max(...r.map(e => i < e.n ? c.bottom : i === e.n ? e.y : 0))); if (to > from) q.shapes.push(S.line(W - m - sw - gap / 2, from, W - m - sw - gap / 2, to, '#9a958a', .6)); q.rects.unshift({ x: 0, y: 0, w: W, h: PAGE.h, color: '#f8f5ee' }); }); return r;
    }, sample: { ...JOBS.a, skills: 'harmonogramy, budżetowanie, MS Project, Jira, Excel, negocjacje' } },

  luk: { ...base, name: 'Łuk', note: 'Łuki w ciepłych kolorach ziemi i spokojny, jasny układ.', ink: '#bd5b38', font: 'Nunito', headFont: 'PlayfairDisplay', margin: 40, k: 1.01, gap: 1.14, headSize: 1.36, tag: { fill: () => '#f3e3d3', r: 4 },
    draw(c) {
      const { t, base: b, ink, dark, PAGE } = c, m = t.margin, W = PAGE.w, sw = 172, h = 196, cx = m + sw / 2, x = m + sw + 32, w = W - x - m, p = c.page(0), arch = (r, fill) => S.path([['M', cx - r, h], ['L', cx - r, h - 86], ['C', cx - r, h - 86 - r * .5523, cx - r * .5523, h - 86 - r, cx, h - 86 - r], ['C', cx + r * .5523, h - 86 - r, cx + r, h - 86 - r * .5523, cx + r, h - 86], ['L', cx + r, h], ['Z']], { fill });
      p.shapes.push(arch(sw / 2, ink)); if (c.cv.photo) { p.shapes.push(arch(sw / 2 - 9, '#f0d9c3')); c.picture(cx - 62, h - 86 - 62, 124, 'round'); } else for (const [r, f] of [[68, '#fdfaf6'], [58, '#e2a877'], [40, '#fdfaf6'], [30, '#7f8a5b'], [14, '#fdfaf6']]) p.shapes.push(arch(r, f));
      const head = c.column(x, w); person(c, head, { size: b * 3.1, color: '#3a2a22' }, { size: b * 1.4, color: dark }, w); const y = c.flow(head, 40).y + 12; p.shapes.push(S.line(x, y, x + 54, y, ink, 2)); p.shapes.push(S.circle(W - m - 5, 47, 5, { fill: '#e2a877' }), S.circle(W - m - 19, 47, 5, { fill: '#7f8a5b' }), S.circle(W - m - 33, 47, 5, { fill: ink }));
      const bar = c.column(m, sw), main = c.column(x, w); bar.contact(); two(c, main, bar); const r = [c.flow(main, y + 20), c.flow(bar, h + 24)]; for (const q of c.pages) q.rects.unshift({ x: 0, y: 0, w: W, h: PAGE.h, color: '#fdfaf6' }); return r;
    }, sample: JOBS.c },

  skos: { ...base, name: 'Skos', note: 'Ukośny nagłówek w dwóch odcieniach, wąskie wersaliki.', ink: '#1763c9', font: 'Carlito', headFont: 'Oswald', margin: 42, k: 1.08, gap: 1.1, caps: true, headSize: 1.26, headIndent: .95, tag: { fill: i => tint(i, .88), r: 2 },
    headMark: h => { const y = h.y + h.h * .2, s = h.size * .74, x = h.x; return [S.poly([[x + s * .42, y], [x + s * .85, y], [x + s * .43, y + s], [x, y + s]], { fill: h.ink })]; },
    draw(c) {
      const { t, base: b, ink, over, cv, PAGE } = c, m = t.margin, W = PAGE.w, size = 112, off = 170, w = W - 2 * m - off, head = c.column(m, w), deep = mix(ink, '#0a1020', .62), p = c.page(0); person(c, head, { size: b * 3.2, color: over, up: true, lead: 1.26 }, { size: b * 1.45, color: over }, w);
      const h = Math.max(150, tall(head) + 74), low = h - 62; c.flow(head, Math.max(24, (h - 26 - tall(head)) / 2));
      p.shapes.push(S.poly([[0, 0], [W, 0], [W, low + 26], [0, h + 26]], { fill: tint(ink, .72) }), S.poly([[0, 0], [W, 0], [W, low + 12], [0, h + 12]], { fill: deep }), S.poly([[0, 0], [W, 0], [W, low - 14], [0, h - 8 + 8]], { fill: ink }));
      if (cv.photo) { p.shapes.push(S.circle(W - m - size / 2, 26 + size / 2, size / 2 + 5, { fill: '#ffffff' })); c.picture(W - m - size, 26, size, 'round'); } else for (let i = 0; i < 4; i++) { const x = W - 46 - i * 34; p.shapes.push(S.poly([[x + 24, 0], [x + 38, 0], [x - 6, 60 - i * 9], [x - 20, 60 - i * 9]], { fill: mix(ink, '#ffffff', .18 + i * .13) })); }
      const sw = 168, gap = 30, bar = c.column(W - m - sw, sw), main = c.column(m, c.full - sw - gap); bar.contact(); two(c, main, bar); return [c.flow(main, h + 44), c.flow(bar, Math.max(low + 54, cv.photo ? 26 + size + 26 : 0))];
    }, sample: JOBS.b },

  mozaika: { ...base, name: 'Mozaika', note: 'Kolorowe kafle w rogu i duże, proste pismo.', ink: '#0f7c6e', font: 'Manrope', margin: 42, k: .98, gap: 1.18, headSize: 1.26, tag: { fill: i => tint(i, .87), r: 3 },
    draw(c) {
      const { t, base: b, ink, dark, cv, PAGE } = c, m = t.margin, W = PAGE.w, s = 46, p = c.page(0), cols = 5, rows = 3, gx = W - cols * s, w = gx - m - 22, COL = [ink, '#f2b632', '#e4572e', '#17324d', '#f6e7cb'];
      // Kafel: 0 pełny, 1-4 ćwiartka koła z rogu, 5 koło, 6 trójkąt.
      const tile = (i, j, bg, fg, kind) => { const x = gx + i * s, y = j * s, K = .5523 * s; p.shapes.push(S.rect(x, y, s + .4, s + .4, { fill: COL[bg] })); const o = { fill: COL[fg] }, q = { 1: [x, y, 1, 1], 2: [x + s, y, -1, 1], 3: [x + s, y + s, -1, -1], 4: [x, y + s, 1, -1] }[kind];
        if (q) { const [a, d, u, v] = q; p.shapes.push(S.path([['M', a, d], ['L', a + u * s, d], ['C', a + u * s, d + v * K, a + u * K, d + v * s, a, d + v * s], ['Z']], o)); } if (kind === 5) p.shapes.push(S.circle(x + s / 2, y + s / 2, s * .3, o)); if (kind === 6) p.shapes.push(S.poly([[x, y + s], [x + s, y], [x + s, y + s]], o)); };
      [[0, 1, 1], [1, 0, 5], [3, 4, 2], [4, 2, 6], [0, 1, 3], [3, 2, 4], [4, 0, 3], [2, 1, 5], [0, 4, 1], [1, 3, 6], [4, 1, 2], [0, 4, 5], [1, 2, 4], [3, 0, 1], [2, 4, 3]].forEach(([bg, fg, k], n) => { const i = n % cols, j = Math.floor(n / cols); if (!(cv.photo && i > 1 && i < 5 && j < 3)) tile(i, j, bg, fg, k); });
      if (cv.photo) c.picture(gx + 2 * s, 0, 3 * s, 'square'); const h = rows * s, head = c.column(m, w); person(c, head, { size: b * 3, color: '#17324d', lead: 1.22 }, { size: b * 1.4, color: dark }, w); const end = Math.max(h, c.flow(head, Math.max(30, (h - tall(head)) / 2 + 8)).y) + 30;
      const sw = 170, gap = 30, bar = c.column(m, sw), x = m + sw + gap, main = c.column(x, W - m - x); bar.contact(); two(c, main, bar); return [c.flow(main, end), c.flow(bar, end)];
    }, sample: JOBS.c },

  szwajcarski: { ...base, name: 'Szwajcarski', note: 'Wielkie nazwisko, czerwony akcent i mocne linie siatki.', ink: '#df2020', font: 'Manrope', margin: 40, k: .98, gap: 1.3, headSize: 1.14, headGap: .45, levels: false,
    headMark: h => [S.line(h.x, h.y - 5, h.x + h.w, h.y - 5, '#111111', 1.8)],
    draw(c) {
      const { t, base: b, ink, cv, PAGE } = c, m = t.margin, W = PAGE.w, p = c.page(0), sw = 146, gap = 26, x = m + sw + gap, w = W - m - x, size = 104, off = cv.photo ? size + 18 : 0, black = '#111111';
      p.rects.push({ x: 0, y: 0, w: m + sw, h: 18, color: ink }); const head = c.column(m, c.full - off); person(c, head, { size: b * 4.2, color: black, lead: 1.24 }, { size: b * 1.5, style: 'bold', color: c.dark, lead: 1.7 }, c.full - off);
      const end = Math.max(c.flow(head, 44).y, off ? 44 + size : 0) + 26; if (off) c.picture(W - m - size, 44, size);
      const bar = c.column(m, sw, { head: black, icon: ink }), main = c.column(x, w, { head: black }); bar.contact(); two(c, main, bar); const r = [c.flow(main, end), c.flow(bar, end)]; for (const q of c.pages) q.rects.push({ x: W - m - 18, y: PAGE.h - 18, w: 18 + m, h: 18, color: ink }); return r;
    }, sample: { ...JOBS.b } }
};
for (const t of Object.values(T)) {
  const draw = t.draw; t.ats = false;
  t.draw = c => { c.late = []; const ends = draw(c); c.page(0).ops.push(...c.late); return ends; }; // inicjały na końcu tekstu, żeby nie wchodziły w treść
}
CV.add(T);
})();
