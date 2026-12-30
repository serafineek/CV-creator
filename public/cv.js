// Silnik CV: dane -> układ (lista linii tekstu) -> PDF albo podgląd SVG.
// Podgląd i PDF powstają z tego samego układu, więc wyglądają tak samo.
const CV = (() => {
  const PAGE = { w: 595.28, h: 841.89 };

  // Języki CV: nazwa w menu, domyślne tytuły sekcji i klauzula.
  const HEADS = {
    pl: { lang: 'Polski', summary: 'Podsumowanie zawodowe', exp: 'Doświadczenie zawodowe', edu: 'Wykształcenie', skills: 'Umiejętności', langs: 'Języki obce', certs: 'Certyfikaty i szkolenia', projects: 'Projekty', hobby: 'Zainteresowania', now: 'obecnie', phone: 'Telefon', email: 'E-mail',
      rodo: 'Wyrażam zgodę na przetwarzanie moich danych osobowych w celu prowadzenia rekrutacji na stanowisko, na które aplikuję.' },
    en: { lang: 'Angielski', summary: 'Professional Summary', exp: 'Work Experience', edu: 'Education', skills: 'Skills', langs: 'Languages', certs: 'Certifications', projects: 'Projects', hobby: 'Interests', now: 'Present', phone: 'Phone', email: 'Email',
      rodo: 'I hereby consent to the processing of my personal data for the purpose of the recruitment process for the position I am applying for.' },
    de: { lang: 'Niemiecki', summary: 'Berufsprofil', exp: 'Berufserfahrung', edu: 'Ausbildung', skills: 'Kenntnisse', langs: 'Sprachkenntnisse', certs: 'Zertifikate und Weiterbildungen', projects: 'Projekte', hobby: 'Interessen', now: 'heute', phone: 'Telefon', email: 'E-Mail',
      rodo: 'Ich willige in die Verarbeitung meiner personenbezogenen Daten zum Zweck des Bewerbungsverfahrens für die Stelle ein, auf die ich mich bewerbe.' },
    uk: { lang: 'Ukraiński', summary: 'Професійний профіль', exp: 'Досвід роботи', edu: 'Освіта', skills: 'Навички', langs: 'Іноземні мови', certs: 'Сертифікати та курси', projects: 'Проєкти', hobby: 'Інтереси', now: 'дотепер', phone: 'Телефон', email: 'Ел. пошта',
      rodo: 'Я даю згоду на обробку моїх персональних даних з метою проведення набору на посаду, на яку я подаю заявку.' },
    fr: { lang: 'Francuski', summary: 'Profil professionnel', exp: 'Expérience professionnelle', edu: 'Formation', skills: 'Compétences', langs: 'Langues', certs: 'Certifications', projects: 'Projets', hobby: 'Centres d’intérêt', now: 'aujourd’hui', phone: 'Téléphone', email: 'E-mail',
      rodo: 'J’accepte le traitement de mes données personnelles dans le cadre du processus de recrutement pour le poste auquel je postule.' },
    es: { lang: 'Hiszpański', summary: 'Perfil profesional', exp: 'Experiencia laboral', edu: 'Formación académica', skills: 'Habilidades', langs: 'Idiomas', certs: 'Certificaciones', projects: 'Proyectos', hobby: 'Intereses', now: 'actualidad', phone: 'Teléfono', email: 'Correo electrónico',
      rodo: 'Doy mi consentimiento para el tratamiento de mis datos personales con el fin de llevar a cabo el proceso de selección para el puesto al que me presento.' },
    it: { lang: 'Włoski', summary: 'Profilo professionale', exp: 'Esperienza lavorativa', edu: 'Istruzione e formazione', skills: 'Competenze', langs: 'Lingue', certs: 'Certificazioni', projects: 'Progetti', hobby: 'Interessi', now: 'oggi', phone: 'Telefono', email: 'E-mail',
      rodo: 'Acconsento al trattamento dei miei dati personali ai fini del processo di selezione per la posizione per cui mi candido.' },
    nl: { lang: 'Niderlandzki', summary: 'Profiel', exp: 'Werkervaring', edu: 'Opleiding', skills: 'Vaardigheden', langs: 'Talen', certs: 'Certificaten en cursussen', projects: 'Projecten', hobby: 'Interesses', now: 'heden', phone: 'Telefoon', email: 'E-mail',
      rodo: 'Ik geef toestemming voor de verwerking van mijn persoonsgegevens ten behoeve van de sollicitatieprocedure voor de functie waarop ik solliciteer.' },
    cs: { lang: 'Czeski', summary: 'Profesní profil', exp: 'Pracovní zkušenosti', edu: 'Vzdělání', skills: 'Dovednosti', langs: 'Jazykové znalosti', certs: 'Certifikáty a kurzy', projects: 'Projekty', hobby: 'Zájmy', now: 'současnost', phone: 'Telefon', email: 'E-mail',
      rodo: 'Souhlasím se zpracováním svých osobních údajů za účelem výběrového řízení na pozici, o kterou se ucházím.' }
  };

  // ats: jedna kolumna czytana po kolei. Szablony bez ats mają dwie kolumny i są oznaczone w kreatorze.
  const STD = ['summary', 'exp', 'edu', 'skills', 'langs', 'certs', 'projects', 'hobby'], SIDE = ['skills', 'langs', 'certs', 'hobby'];
  const TPL = {
    classic: { ats: true, name: 'Klasyczny', note: 'Szeryfowy, wyśrodkowany nagłówek. Finanse, prawo, administracja.', font: 'LiberationSerif', center: true, rule: true, margin: 56, k: 1.04, gap: 1, order: STD },
    modern: { ats: true, name: 'Nowoczesny', note: 'Czysty, z większym oddechem. Marketing, sprzedaż, biuro.', font: 'Carlito', margin: 54, k: 1.08, gap: 1.12, order: STD },
    compact: { ats: true, name: 'Techniczny', note: 'Zwarty, umiejętności na początku. IT, inżynieria, produkcja.', font: 'LiberationSans', rule: true, margin: 46, k: .93, gap: .82, order: ['summary', 'skills', 'exp', 'projects', 'edu', 'certs', 'langs', 'hobby'], joined: true },
    manager: { ats: true, name: 'Menedżerski', note: 'Gruba linia pod nagłówkiem, tytuły wersalikami, daty po prawej.', font: 'Carlito', caps: true, bar: true, right: true, margin: 54, k: 1.08, gap: 1.05, order: STD },
    academic: { ats: true, name: 'Akademicki', note: 'Szeryfowy, wykształcenie na początku. Studenci, nauka, edukacja.', font: 'LiberationSerif', rule: true, right: true, margin: 60, k: 1.04, gap: .95, order: ['summary', 'edu', 'exp', 'projects', 'certs', 'skills', 'langs', 'hobby'] },
    bands: { ats: true, name: 'Wyrazisty', note: 'Tytuły sekcji na jasnym pasku. Handel, obsługa klienta, logistyka.', font: 'LiberationSans', band: true, margin: 50, k: .95, gap: .95, order: STD },
    sidebar: { ats: false, name: 'Z paskiem bocznym', note: 'Kolorowy pasek ze zdjęciem, kontaktem i umiejętnościami.', font: 'Carlito', kind: 'sidebar', side: SIDE, margin: 40, k: 1.04, gap: 1, order: STD },
    banner: { ats: false, name: 'Z kolorowym nagłówkiem', note: 'Duży nagłówek ze zdjęciem, pod nim dwie kolumny.', font: 'LiberationSans', kind: 'banner', side: SIDE, margin: 42, k: .92, gap: 1, order: STD }
  };
  const CONTACT = { pl: 'Kontakt', en: 'Contact', de: 'Kontakt', uk: 'Контакти', fr: 'Contact', es: 'Contacto', it: 'Contatti', nl: 'Contact', cs: 'Kontakt' };

  const known = new Set(window.CV_CHARS);
  const missing = new Set();
  // Wklejony tekst bywa pełen znaków, które psują odczyt: rozbite ogonki, ligatury, twarde spacje.
  const clean = s => {
    s = String(s ?? '').normalize('NFC')
      .replace(/[\uFB00-\uFB06]/g, c => c.normalize('NFKC'))
      .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000\t]/g, ' ')
      .replace(/[\u00AD\u200B-\u200F\u2028-\u202E\u2060\uFE0E\uFE0F\uFEFF]/g, '')
      .replace(/[\u2010\u2011]/g, '-');
    let out = '';
    for (const c of s) { if (c === '\n' || known.has(c)) out += c; else if (c !== '\r') missing.add(c); }
    return out.replace(/ {2,}/g, ' ').trim();
  };
  const lines = s => clean(s).split('\n').map(l => l.replace(/^\s*[•\-–*]\s+/, '').trim()).filter(Boolean);
  const filled = list => list.some(e => Object.values(e).some(v => typeof v === 'string' && v.trim()));
  const own = (cv, id) => (cv.custom || []).find(c => c.id === id);
  const has = (cv, id) => {
    const c = own(cv, id);
    if (c) return c.kind === 'entries' ? filled(c.items) : !!clean(c.text);
    return Array.isArray(cv[id]) ? filled(cv[id]) : !!clean(cv[id]);
  };
  // Kolejność: wybrana przez użytkownika albo z szablonu; nowe sekcje trafiają na koniec.
  const order = cv => {
    const base = (TPL[cv.tpl] || TPL.modern).order, all = [...base, ...(cv.custom || []).map(c => c.id)];
    const chosen = (cv.order || base).filter(id => all.includes(id));
    return [...chosen, ...all.filter(id => !chosen.includes(id))];
  };
  const title = (cv, id) => { const c = own(cv, id); return clean(c ? c.title : cv.titles?.[id]) || (c ? '' : (HEADS[cv.lang] || HEADS.pl)[id]); };

  // Kontrast wg WCAG: tekst na kolorowym tle i kolorowe tytuły muszą dać się przeczytać także przy jasnym kolorze.
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) || 0);
  const lum = c => rgb(c).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  const onInk = c => contrast(c, '#ffffff') >= 4.5 ? '#ffffff' : '#111111';
  const legible = c => { while (contrast(c, '#ffffff') < 4.5) c = '#' + rgb(c).map(v => Math.floor(v * .92).toString(16).padStart(2, '0')).join(''); return c; };
  const FONTS = ['Carlito', 'LiberationSans', 'LiberationSerif'];
  const shown = (cv, id) => has(cv, id) && !cv.hidden?.includes(id);

  function newDoc() {
    const doc = new jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true });
    for (const [key, data] of Object.entries(window.CV_FONTS)) {
      const [family, style] = key.split('-');
      doc.addFileToVFS(key + '.ttf', data);
      doc.addFont(key + '.ttf', family, style === 'Regular' ? 'normal' : style.toLowerCase());
    }
    return doc;
  }
  let ruler, faces = 0;

  // Kształty do rysunków w szablonach: te same trafiają do podglądu SVG i do PDF.
  const K = .5523, S = {
    path: (d, o) => ({ d, ...o }),
    poly: (pts, o) => ({ d: [...pts.map(([x, y], i) => [i ? 'L' : 'M', x, y]), ['Z']], ...o }),
    line: (x, y, x2, y2, color, lw = .7, dash) => ({ d: [['M', x, y], ['L', x2, y2]], stroke: color, lw, dash }),
    rect: (x, y, w, h, o) => S.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o),
    circle: (x, y, r, o) => ({ d: [['M', x + r, y], ['C', x + r, y + r * K, x + r * K, y + r, x, y + r], ['C', x - r * K, y + r, x - r, y + r * K, x - r, y], ['C', x - r, y - r * K, x - r * K, y - r, x, y - r], ['C', x + r * K, y - r, x + r, y - r * K, x + r, y], ['Z']], ...o }),
    round: (x, y, w, h, r, o) => { r = Math.min(r, w / 2, h / 2); const k = r * (1 - K), X = x + w, Y = y + h; return { d: [['M', x + r, y], ['L', X - r, y], ['C', X - k, y, X, y + k, X, y + r], ['L', X, Y - r], ['C', X, Y - k, X - k, Y, X - r, Y], ['L', x + r, Y], ['C', x + k, Y, x, Y - k, x, Y - r], ['L', x, y + r], ['C', x, y + k, x + k, y, x + r, y], ['Z']], ...o }; },
    leaf: (x, y, len, deg, wide, o) => { const a = deg * Math.PI / 180, at = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; return { d: [['M', x, y], ['C', ...at(len * .25, -wide), ...at(len * .7, -wide * .9), ...at(len, 0)], ['C', ...at(len * .7, wide * .9), ...at(len * .25, wide), x, y], ['Z']], ...o }; },
    icon: (kind, x, y, s, color) => { const o = { stroke: color, lw: s * .1 }; return {
      email: [S.round(x, y + s * .14, s, s * .72, s * .1, o), { d: [['M', x + s * .06, y + s * .24], ['L', x + s / 2, y + s * .58], ['L', x + s * .94, y + s * .24]], ...o }],
      phone: [S.round(x + s * .22, y, s * .56, s, s * .12, o), S.line(x + s * .42, y + s * .84, x + s * .58, y + s * .84, color, s * .1)],
      city: [{ d: [['M', x + s / 2, y + s], ['C', x + s * .1, y + s * .55, x + s * .14, y, x + s / 2, y], ['C', x + s * .86, y, x + s * .9, y + s * .55, x + s / 2, y + s], ['Z']], ...o }, S.circle(x + s / 2, y + s * .36, s * .12, o)],
      links: [S.circle(x + s / 2, y + s / 2, s * .48, o), S.line(x + s * .02, y + s / 2, x + s * .98, y + s / 2, color, s * .1), { d: [['M', x + s / 2, y + s * .02], ['C', x + s * .2, y + s * .3, x + s * .2, y + s * .7, x + s / 2, y + s * .98], ['C', x + s * .8, y + s * .7, x + s * .8, y + s * .3, x + s / 2, y + s * .02]], ...o }]
    }[kind]; }
  };
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const tint = (c, k) => mix(c, '#ffffff', k);
  // Podział „a, b (c, d)” na elementy, przecinki w nawiasach zostają.
  const split = s => s.split(/[,;]\s+(?![^()]*\))/).map(x => x.trim()).filter(Boolean);

  function layout(cv) {
    missing.clear();
    const known = Object.keys(window.CV_FONTS).length; if (!ruler || faces !== known) { ruler = newDoc(); faces = known; }
    const T = TPL[cv.tpl] || TPL.modern, H = HEADS[cv.lang] || HEADS.pl, ink = cv.color || '#000000', dark = legible(ink), over = onInk(ink), loose = +cv.lead || 1;
    const real = (f, alt) => window.CV_FONTS[f + '-Bold'] ? f : alt, font = FONTS.includes(cv.font) ? cv.font : real(T.font, 'Carlito'), headFont = FONTS.includes(cv.font) || !T.headFont ? font : real(T.headFont, font);
    const t = { ...T, font, headFont, margin: cv.margin ? cv.margin * 2.8346 : T.margin };
    const base = (+cv.size || 10.5) * t.k, top = t.margin * .9, bottom = PAGE.h - top, full = PAGE.w - 2 * t.margin;
    // Znak, którego nie ma w kroju szablonu, dostaje krój zapasowy.
    const face = (s, f) => { const gaps = window.CV_GAPS?.[f]; return gaps && [...s].some(c => gaps.includes(c)) ? 'LiberationSans' : f; };
    const width = (s, size, style, f = t.font) => { ruler.setFont(face(s, f), window.CV_FONTS[f + '-Regular'] ? style : 'bold'); ruler.setFontSize(size); return ruler.getTextWidth(s); };
    const pages = [], page = i => pages[i] ??= { ops: [], rules: [], rects: [], images: [], shapes: [] };
    page(0);

    const wrap = (text, size, style, max, f) => {
      const out = []; let cur = '';
      for (let word of text.split(' ')) {
        const next = cur ? cur + ' ' + word : word;
        if (width(next, size, style, f) <= max) { cur = next; continue; }
        if (cur) out.push(cur);
        while (width(word, size, style, f) > max) { let n = word.length; while (n > 1 && width(word.slice(0, n), size, style, f) > max) n--; const h = word.lastIndexOf('-', n - 1); if (h > 2) n = h + 1; out.push(word.slice(0, n)); word = word.slice(n); }
        cur = word;
      }
      if (cur) out.push(cur);
      return out;
    };

    const links = lines(cv.links).map(l => l.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));

    // Kolumna zbiera wiersze {h, before, keep, ops}; flow() rozkłada je potem na strony.
    function column(x0, W, c = {}) {
      const fg = c.fg || '#000000', dim = c.dim || '#444444', hd = c.head || dark, rows = [];
      let sec = 'who', inset = 0, aside = [], lead = 0, room = 0;
      // Tytuł sekcji z boku (aside) staje przy pierwszym wierszu jej treści i w całości przed nią, żeby ATS czytał po kolei.
      const push = row => { if (aside.length) { row.ops.unshift(...aside); aside = []; } room--; if (lead) { row.before = lead; row.top = true; lead = 0; } rows.push(row); return row; };
      const text = (s, o = {}) => {
        s = clean(s).replace(/\n/g, ' '); if (!s) return;
        const size = o.size || base, style = o.style || 'normal', ind = (o.indent || 0) + inset, f = o.font || t.font;
        wrap(s, size, style, W - ind, f).forEach((l, i, all) => {
          const x = o.center ? x0 + (W - width(l, size, style, f)) / 2 : x0 + ind, ops = [], color = o.color || fg;
          if (o.bullet && !i) ops.push({ s: '•', x: x0 + inset + 2, size, style, color: t.dot || color, sec, ref: o.ref });
          ops.push({ s: l, x, size, style, color, sec, ref: o.ref, font: face(l, f) });
          push({ h: size * (o.lead || 1.36) * loose, size, before: i ? 0 : (o.before || 0), keep: o.keep || (i === 0 && all.length > 1), ops });
        });
      };
      const space = h => rows.push({ h, before: 0, keep: true, ops: [] });
      const mark = (row, fn) => { if (row) (row.marks ??= []).push(fn); };
      const head = s => {
        const from = rows.length, size = base * (t.headSize || 1.22), f = t.headFont, label = t.caps ? s.toUpperCase() : s;
        if (c.aside) { const fit = Math.max(size * .8, Math.min(size, size * c.aside.w / width(label, size, 'bold', f) * .99)); aside = wrap(label, fit, 'bold', c.aside.w, f).map((l, i) => ({ s: l, x: c.aside.x, size: fit, dy: i * fit * 1.2, style: 'bold', color: hd, sec, font: face(l, f) })); room = aside.length; lead = from ? base * 1.5 * t.gap : 0; return; }
        text(label, { size, style: 'bold', color: hd, font: f, center: t.centerHead, before: base * 1.15 * t.gap, keep: true, lead: t.band ? 1.45 : 1.3, indent: t.band ? 7 : t.headIndent ? base * t.headIndent : 0 });
        if (rows.length === from) return;
        if (t.rule) rows[rows.length - 1].rule = hd;
        if (t.band) for (const r of rows.slice(from)) r.band = '#e9ecf2';
        const own = rows.slice(from), draw = r => { const o = r.ops[0], tw = width(o.s, size, 'bold', f); mark(r, y => t.headMark({ x: x0, y, w: W, h: r.h, size, tw, tx: o.x, color: hd, ink, base })); };
        if (t.headMark) (t.headEach ? own : [t.centerHead || t.headLast ? own.at(-1) : own[0]]).forEach(draw);
        space(base * (t.band ? .45 : t.headGap || .32));
      };
      const bullets = (s, ref) => lines(s).forEach(l => text(l, { bullet: true, indent: base * 1.15, ref }));
      const span = e => [clean(e.from), e.now ? H.now : clean(e.to)].filter(Boolean).join(' – ');
      const entry = (e, i, name, place, ref) => {
        const when = span(e), big = { style: 'bold', size: base * 1.05, ...(t.titleFont && { font: t.headFont }) }, dateFont = t.dateFont ? t.headFont : t.font, small = base * (t.dateSize || 1);
        // Data po prawej stronie tytułu tylko wtedy, gdy oba mieszczą się w jednej linii.
        const beside = (t.right || t.entry === 'leader') && name && when && width(name, big.size, 'bold', big.font) + width(when, small, 'normal', dateFont) + 14 <= W - inset, left = t.entry === 'left' && name && when && inset;
        const parts = [[name, { ...big, ref: ref + '.title' }]], at = { ref: ref + '.org' }, on = { ref: ref + '.from' };
        if (t.joined) parts.push([[place, when].filter(Boolean).join(' | '), { color: '#333333', ...at }]);
        else { parts.push([place, t.placeColor ? { color: t.placeColor(ink), ...at } : at]); if (!beside && !left) parts.push([when, { color: dim, font: dateFont, size: small, ...on }]); }
        const from = rows.length, real = parts.filter(p => p[0]), more = lines(e.desc).length;
        real.forEach(([s, o], n) => {
          text(s, { ...o, keep: n < real.length - 1 || more > 0, before: n || !i ? 0 : base * .62 * t.gap });
          if (!n && (beside || left)) {
            const row = rows[from], w = width(when, small, 'normal', dateFont), at = { s: when, size: small, style: 'normal', color: dim, sec, font: face(when, dateFont), ...on };
            if (left) row.ops.unshift({ ...at, x: x0 }); else row.ops.push({ ...at, x: x0 + W - w });
            if (t.entry === 'leader') { const a = x0 + inset + width(name, big.size, 'bold', big.font) + 5; mark(row, y => [S.line(a, y + row.size * .92, x0 + W - w - 5, y + row.size * .92, dim, .8, [.8, 2.6])]); }
          }
        });
        bullets(e.desc, ref + '.desc');
        return rows.slice(from);
      };
      const entries = (list, ref) => {
        const all = list.map((e, n) => [e, n]).filter(([e]) => e.title || e.org || e.desc), font = t.dateFont ? t.headFont : t.font;
        if (t.entry === 'left') inset = labelW(all.map(([e]) => width(span(e), base * (t.dateSize || 1), 'normal', font)));
        if (t.entry === 'route') inset = base * 1.7;
        all.forEach(([e, n], i) => {
          const own = entry(e, i, clean(e.title), [clean(e.org), clean(e.city)].filter(Boolean).join(', '), `${ref}.${n}`);
          if (t.entry === 'route') { const x = x0 + base * .45; own.forEach((r, k) => mark(r, y => [
            i < all.length - 1 ? S.line(x, k ? y : y + base * .7, x, y + r.h + (k === own.length - 1 ? base * .7 * t.gap : 0), t.routeColor, 1.4, [3, 2.4]) : null,
            k ? null : S.circle(x, y + base * .72, base * .36, { fill: i ? '#ffffff' : t.routeColor, stroke: t.routeColor, lw: 1.6 })].filter(Boolean))); }
        });
        inset = 0;
      };
      // Szerokość kolumny z datami i kategoriami po lewej. Zbyt szeroka wraca nad treść.
      const labelW = list => { const w = Math.max(0, ...list); return w && w < W * .34 ? Math.max(w + 14, t.labelMin || 0) : 0; };
      const tags = (s, ref) => lines(s).forEach((l, n) => {
        const m = l.match(/^([^:]{2,40}): (.+)$/), items = split(m ? m[2] : l), size = base * .93, px = size * .62, h = size * 1.72;
        if (m) text(m[1], { ref, style: 'bold', size, before: n ? base * .5 : 0, keep: true });
        let x = W + 1, row;
        for (const item of items) {
          const w = width(item, size, 'normal') + 2 * px; if (w > W) { text(item, { ref, before: 2 }); x = W + 1; continue; }
          if (x + w > W) { row = push({ h: h + 4, size, before: 0, ops: [], keep: false }); x = 0; }
          const at = x0 + x; row.ops.push({ s: item, x: at + px, size, style: 'normal', color: t.tag.color || fg, sec, ref, dy: size * .32, font: face(item, t.font) }); mark(row, y => [S.round(at, y, w, h, t.tag.r ?? h / 2, { fill: t.tag.fill?.(ink), stroke: t.tag.stroke?.(ink), lw: .8 })]); x += w + 4;
        }
      });
      // „Kategoria: a, b” z kategorią w lewej kolumnie.
      const table = (s, ref) => {
        const all = lines(s).map(l => l.match(/^([^:]{2,40}): (.+)$/) || [0, '', l]), w = labelW(all.map(m => width(m[1], base, 'bold')));
        all.forEach(([, k, v]) => { inset = k ? w : 0; text(k && !w ? k + ': ' + v : v, { ref, before: 2 }); inset = 0; if (k && w) { const at = rows.findLast(r => r.ops.some(o => o.ref === ref && o.s === wrap(v, base, 'normal', W - w)[0])); at?.ops.unshift({ s: k + ':', x: x0, size: base, style: 'bold', color: fg, sec, ref }); } });
      };
      const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
      const levels = () => lines(cv.langs).forEach((l, n) => {
        text(l, { ref: 'langs', before: n ? base * .35 : 0 }); const k = CEFR.indexOf(l.match(/\b([ABC][12])\b/)?.[1]); if (k < 0) return;
        const w = Math.min(W, 150), g = 3, one = (w - 5 * g) / 6; mark(push({ h: base * .75, size: base, before: 0, ops: [] }), y => CEFR.map((_, i) => S.round(x0 + i * (one + g), y + 1, one, 3.2, 1.6, { fill: i <= k ? c.bar || ink : c.rest || tint(ink, .8) })));
      });
      // Długi adres zmniejsza się, żeby nie pękał w połowie.
      const fit = (v, max) => Math.max(base * .68, Math.min(base, base * max / width(v, base, 'normal') * .995));
      const contact = (label = true) => {
        const items = [[cv.email, 'email'], [cv.phone, 'phone'], [cv.city, 'city'], ...links.map(l => [l, 'links'])].filter(i => clean(i[0])); if (!items.length) return;
        if (label) head(CONTACT[cv.lang] || CONTACT.pl);
        items.forEach(([v, ref], i) => { const from = rows.length; text(v, { ref, indent: base * 1.65, before: i ? 2.5 : 0, size: fit(clean(v), W - base * 1.65) }); mark(rows[from], y => S.icon(ref, x0, y + base * .16, base, c.icon || hd)); });
      };
      const mid = { center: t.centerText }, paragraphs = (s, ref) => clean(s).split('\n').forEach(l => text(l, { ref, ...mid }));
      const draw = {
        summary: () => paragraphs(cv.summary, 'summary'),
        exp: () => entries(cv.exp, 'exp'), edu: () => entries(cv.edu, 'edu'), projects: () => entries(cv.projects, 'projects'),
        skills: () => t.tag ? tags(cv.skills, 'skills') : t.entry === 'left' ? table(cv.skills, 'skills') : lines(cv.skills).forEach(l => text(l, { ref: 'skills', ...mid })),
        langs: () => t.levels ? levels() : t.centerText ? text(lines(cv.langs).join('  •  '), { ref: 'langs', ...mid }) : lines(cv.langs).forEach(l => text(l, { ref: 'langs' })),
        certs: () => t.centerText ? lines(cv.certs).forEach(l => text(l, { ref: 'certs', ...mid })) : bullets(cv.certs, 'certs'),
        hobby: () => text(cv.hobby, { ref: 'hobby', ...mid })
      };
      const section = id => {
        if (!shown(cv, id)) return;
        sec = id;
        const s = title(cv, id), o = own(cv, id); if (s) head(s);
        const ref = o && 'custom.' + cv.custom.indexOf(o);
        if (!o) draw[id](); else if (o.kind === 'entries') entries(o.items, ref + '.items'); else if (o.kind === 'text') paragraphs(o.text, ref + '.text'); else bullets(o.text, ref + '.text');
        while (room > 0) push({ h: base * 1.4 * loose, size: base, before: 0, ops: [] });
        lead = 0;
      };
      const rodo = () => { sec = 'rodo'; if (cv.rodo && clean(cv.rodoText)) text(cv.rodoText, { ref: 'rodoText', size: Math.max(7.5, base * .78), color: dim, before: base * 1.6 }); };
      return { rows, x0, W, text, head, space, section, rodo, contact, mark };
    }

    // Podział na strony: nagłówek i początek wpisu nigdy nie zostają same na dole.
    function flow({ rows, x0, W }, start = top) {
      let n = 0, y = start, fresh = true;
      for (let i = 0; i < rows.length;) {
        let j = i; while (rows[j].keep && j < rows.length - 1 && j - i < 12) j++;
        const group = rows.slice(i, j + 1), need = group.reduce((a, r) => a + r.h + r.before, 0);
        if (y + need > bottom && !fresh) { n++; y = top; fresh = true; }
        for (const r of group) {
          if (!fresh) y += r.before;
          fresh = false;
          const p = page(n);
          if (r.band) p.rects.push({ x: x0, y, w: W, h: r.h, color: r.band });
          for (const o of r.ops) p.ops.push({ ...o, y: y + r.size * (r.band ? 1.06 : .98) + (o.dy || 0) });
          for (const m of r.marks || []) p.shapes.push(...m(y));
          y += r.h;
          if (r.rule) p.rules.push({ x: x0, w: W, y: y + 1, color: r.rule, lw: r.lw || .7 });
        }
        i = j + 1;
      }
      return { n, y };
    }

    const shape = cv.photo?.shape, picture = (x, y, s, round) => page(0).images.push({ x, y, s, shape: round || shape, src: cv.photo.src, sec: 'who' });
    const all = order(cv), side = t.side ? all.filter(id => t.side.includes(id)) : [], mainIds = all.filter(id => !side.includes(id));
    const contactLine = (col, o) => {
      let cur = '';
      const flush = () => { if (cur) col.text(cur, o); cur = ''; };
      o = { ref: 'email', ...o };
      for (const c of [clean(cv.email) && H.email + ': ' + clean(cv.email), clean(cv.phone) && H.phone + ': ' + clean(cv.phone), clean(cv.city), ...links].filter(Boolean)) {
        const n = cur ? cur + ' | ' + c : c;
        if (cur && width(n, base, 'normal') > col.W) { flush(); cur = c; } else cur = n;
      }
      flush();
    };
    const ends = [];

    if (t.draw) ends.push(...t.draw({ cv, t, base, ink, dark, over, H, PAGE, page, pages, column, flow, width, wrap, face, links, all, side, mainIds, contactLine, picture, nameSize: (s, size, W, f = t.headFont, style = 'bold') => size * Math.max(.45, Math.min(1, W / Math.max(1, ...clean(s).split(' ').map(w => width(w, size, style, f))) * .99)), top, bottom, full, S, mix, tint, onInk, legible, shown: id => shown(cv, id) }));
    else if (t.kind === 'sidebar') {
      const sw = 200, pad = 22, size = 124, white = { fg: over, dim: over, head: over };
      const gl = t.margin * .7, main = column(sw + gl, PAGE.w - sw - gl - t.margin * .85), bar = column(pad, sw - 2 * pad, white);
      main.text(cv.name, { ref: 'name', size: base * 2.2, style: 'bold', color: dark, lead: 1.15 });
      main.text(cv.role, { ref: 'role', size: base * 1.25, lead: 1.5 });
      mainIds.forEach(main.section); main.rodo();
      const contact = [[cv.email, 'email'], [cv.phone, 'phone'], [cv.city, 'city'], ...links.map(l => [l, 'links'])].filter(c => clean(c[0]));
      if (contact.length) { bar.head(CONTACT[cv.lang] || CONTACT.pl); contact.forEach(([c, ref]) => bar.text(c, { ref })); }
      side.forEach(bar.section);
      if (cv.photo) picture((sw - size) / 2, top, size);
      ends.push(flow(main), flow(bar, cv.photo ? top + size + 20 : top));
      for (const p of pages) p.rects.unshift({ x: 0, y: 0, w: sw, h: PAGE.h, color: ink });
    } else if (t.kind === 'banner') {
      const size = 96, white = { fg: over, dim: over, head: over }, sw = 156, gap = 30;
      const intro = column(t.margin, full - (cv.photo ? size + 22 : 0), white);
      intro.text(cv.name, { ref: 'name', size: base * 2.4, style: 'bold', lead: 1.2 });
      intro.text(cv.role, { ref: 'role', size: base * 1.3, lead: 1.6 });
      contactLine(intro);
      const tall = intro.rows.reduce((a, r) => a + r.h, 0), high = Math.max(tall, cv.photo ? size : 0) + 52;
      flow(intro, (high - tall) / 2);
      if (cv.photo) picture(PAGE.w - t.margin - size, (high - size) / 2, size);
      const both = side.some(id => shown(cv, id)), main = column(t.margin, both ? full - sw - gap : full), bar = column(PAGE.w - t.margin - sw, sw);
      mainIds.forEach(main.section); main.rodo(); side.forEach(bar.section);
      ends.push(flow(main, high + 24), flow(bar, high + 24));
      if (both) pages.forEach((p, i) => { const y = i ? top : high + 24; p.rects.push({ x: PAGE.w - t.margin - sw - gap / 2, y, w: .7, h: bottom - y, color: '#cdd2dc' }); });
      pages[0].rects.unshift({ x: 0, y: 0, w: PAGE.w, h: high, color: ink });
    } else {
      // Nagłówek: zwykły tekst w treści strony, nie w stopce ani nagłówku dokumentu.
      const size = 88, beside = cv.photo && !t.center, col = column(t.margin, full), intro = column(t.margin, beside ? full - size - 18 : full);
      if (cv.photo && t.center) intro.space(size + 10);
      intro.text(cv.name, { ref: 'name', size: base * 2.1, style: 'bold', center: t.center, color: dark, lead: 1.2 });
      intro.text(cv.role, { ref: 'role', size: base * 1.22, center: t.center, lead: 1.45 });
      contactLine(intro, { center: t.center });
      const tall = intro.rows.reduce((a, r) => a + r.h, 0);
      col.rows.push(...intro.rows);
      if (beside && tall < size + 4) col.space(size + 4 - tall);
      if (cv.photo) picture(t.center ? (PAGE.w - size) / 2 : PAGE.w - t.margin - size, top, size);
      if (t.bar && col.rows.length) { col.space(base * .5); Object.assign(col.rows[col.rows.length - 1], { rule: ink, lw: 2.2 }); }
      all.forEach(col.section); col.rodo();
      ends.push(flow(col));
    }
    const fill = Math.max(...ends.map(e => e.n + (e.y - top) / (bottom - top)));
    return { pages, font: t.font, fill, plain: pages.flatMap(p => p.ops.map(o => o.s)).join('\n'), missing: [...missing] };
  }

  function drawShape(doc, s) {
    for (const [c, ...a] of s.d) { if (c === 'M') doc.moveTo(...a); else if (c === 'L') doc.lineTo(...a); else if (c === 'C') doc.curveTo(...a); else doc.close(); }
    if (s.fill) doc.setFillColor(s.fill); if (s.stroke) { doc.setDrawColor(s.stroke); doc.setLineWidth(s.lw || 1); doc.setLineDashPattern(s.dash || [], 0); }
    s.fill && s.stroke ? doc.fillStroke() : s.fill ? doc.fill() : doc.stroke();
  }
  const svgShape = s => `<path d="${s.d.map(([c, ...a]) => c + a.map(v => +v.toFixed(2)).join(' ')).join('')}" fill="${s.fill ? esc(s.fill) : 'none'}"${s.stroke ? ` stroke="${esc(s.stroke)}" stroke-width="${s.lw || 1}"${s.dash ? ` stroke-dasharray="${s.dash.join(' ')}"` : ''}` : ''}/>`;

  function pdf(cv) {
    const L = layout(cv), doc = newDoc(), H = HEADS[cv.lang] || HEADS.pl;
    doc.setProperties({ title: ['CV', clean(cv.name)].filter(Boolean).join(' '), author: clean(cv.name), subject: clean(cv.role), keywords: lines(cv.skills).join(', '), creator: 'Kreator CV' });
    doc.setLanguage(cv.lang === 'en' ? 'en-US' : cv.lang);
    L.pages.forEach((p, i) => {
      if (i) doc.addPage();
      for (const r of p.rects) { doc.setFillColor(r.color); doc.rect(r.x, r.y, r.w, r.h, 'F'); }
      for (const s of p.shapes) drawShape(doc, s);
      for (const m of p.images) {
        doc.saveGraphicsState();
        if (m.shape === 'round') { doc.circle(m.x + m.s / 2, m.y + m.s / 2, m.s / 2, null); doc.clip(); doc.discardPath(); }
        doc.addImage(m.src, 'JPEG', m.x, m.y, m.s, m.s);
        doc.restoreGraphicsState();
      }
      doc.setLineDashPattern([], 0); for (const r of p.rules) { doc.setDrawColor(r.color); doc.setLineWidth(r.lw); doc.line(r.x, r.y, r.x + r.w, r.y); }
      for (const o of p.ops) { doc.setFont(o.font || L.font, window.CV_FONTS[(o.font || L.font) + '-Regular'] ? o.style : 'bold'); doc.setFontSize(o.size); doc.setTextColor(o.color); doc.text(o.s, o.x, o.y); }
    });
    return { buffer: doc.output('arraybuffer'), layout: L, H };
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let clipNo = 0;
  const image = m => { const id = 'clip' + ++clipNo, r = m.s / 2;
    return (m.shape === 'round' ? `<clipPath id="${id}"><circle cx="${m.x + r}" cy="${m.y + r}" r="${r}"/></clipPath>` : '') + `<image href="${esc(m.src)}" x="${m.x}" y="${m.y}" width="${m.s}" height="${m.s}" data-sec="who"${m.shape === 'round' ? ` clip-path="url(#${id})"` : ''}/>`; };
  const svg = (L, max = 99) => L.pages.slice(0, max).map((p, i) => `<svg viewBox="0 0 ${PAGE.w} ${PAGE.h}" role="img" aria-label="Strona ${i + 1} z ${L.pages.length}" font-family="${L.font}, sans-serif" style="font-kerning:none;font-variant-ligatures:none">` +
    p.rects.map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${esc(r.color)}"/>`).join('') + p.shapes.map(svgShape).join('') + p.images.map(image).join('') +
    p.rules.map(r => `<path d="M${r.x} ${r.y}h${r.w}" stroke="${esc(r.color)}" stroke-width="${r.lw}"/>`).join('') +
    p.ops.map(o => `<text x="${o.x.toFixed(2)}" y="${o.y.toFixed(2)}" font-size="${o.size.toFixed(2)}" fill="${esc(o.color)}" data-sec="${esc(o.sec)}"${o.ref ? ` data-ref="${esc(o.ref)}"` : ''}${o.style === 'bold' ? ' font-weight="700"' : ''}${o.font && o.font !== L.font ? ` font-family="${o.font}"` : ''}>${esc(o.s)}</text>`).join('') + '</svg>').join('');

  const fileName = cv => 'CV_' + (clean(cv.name).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_') || 'bez_nazwiska');
  // Szablony z rysunkiem (branze.js, ozdobne.js): własny kolor, krój i przykładowa treść.
  const WHO = { name: 'Imię Nazwisko', email: 'imie.nazwisko@example.com', phone: '+48 555 010 203', links: 'linkedin.com/in/imie-nazwisko' };
  const add = list => { for (const [id, t] of Object.entries(list)) {
    const s = t.sample, e = ([title, org, city, from, to, desc = '']) => ({ title, org, city, from, to, now: !to, desc }), rows = k => (s[k] || []).map(x => Array.isArray(x) ? e(x) : x);
    t.sample = { v: 1, lang: 'pl', hobby: '', certs: '', ...WHO, ...s, sample: true, tpl: id, color: t.ink, exp: rows('exp'), edu: rows('edu'), projects: rows('projects') };
    TPL[id] = t;
  } };
  const tall = c => c.rows.reduce((a, r) => a + r.h + r.before, 0), two = (c, main, bar) => { c.mainIds.forEach(main.section); main.rodo(); c.side.forEach(bar.section); };
  // Dane kontaktowe w jednym rzędzie, z ikonami. Zwraca wysokość.
  const strip = (c, x, y, w, color, size, icon) => {
    const items = [[c.cv.email, 'email'], [c.cv.phone, 'phone'], [c.cv.city, 'city'], ...c.links.map(l => [l, 'links'])].map(([v, k]) => [clean(v), k]).filter(i => i[0]), p = c.page(0); let at = 0, line = 0;
    for (const [v, k] of items) { const iw = c.width(v, size, 'normal') + size * 1.5; if (at && at + iw > w) { at = 0; line++; } const yy = y + line * size * 1.75; p.shapes.push(...S.icon(k, x + at, yy + size * .1, size, icon || color)); p.ops.push({ s: v, x: x + at + size * 1.5, y: yy + size * .95, size, style: 'normal', color, sec: 'who', ref: k, font: c.face(v, c.t.font) }); at += iw + size * 1.6; }
    return items.length ? (line + 1) * size * 1.75 : 0;
  };
  // Imię i stanowisko; długie nazwisko się zmniejsza, `up` daje wersaliki.
  const person = (c, col, name, role, W, f = c.t.headFont) => { col.text(name.up ? String(c.cv.name || '').toUpperCase() : c.cv.name, { ref: 'name', style: 'bold', lead: 1.24, font: f, ...name, size: c.nameSize(name.up ? String(c.cv.name || '').toUpperCase() : c.cv.name, name.size, W, f) }); col.text(c.cv.role, { ref: 'role', lead: 1.6, ...role }); };
  return { add, tall, two, strip, person, WHO, FONTS, S, mix, tint, shown, TPL, HEADS, layout, pdf, svg, clean, lines, has, order, title, fileName };
})();
