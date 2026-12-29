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
  let ruler;

  function layout(cv) {
    missing.clear();
    ruler ??= newDoc();
    const T = TPL[cv.tpl] || TPL.modern, H = HEADS[cv.lang] || HEADS.pl, ink = cv.color || '#000000', dark = legible(ink), over = onInk(ink), loose = +cv.lead || 1;
    const t = { ...T, font: FONTS.includes(cv.font) ? cv.font : T.font, margin: cv.margin ? cv.margin * 2.8346 : T.margin };
    const base = (+cv.size || 10.5) * t.k, top = t.margin * .9, bottom = PAGE.h - top, full = PAGE.w - 2 * t.margin;
    const width = (s, size, style) => { ruler.setFont(t.font, style); ruler.setFontSize(size); return ruler.getTextWidth(s); };
    const pages = [], page = i => pages[i] ??= { ops: [], rules: [], rects: [], images: [] };
    page(0);

    const wrap = (text, size, style, max) => {
      const out = []; let cur = '';
      for (let word of text.split(' ')) {
        const next = cur ? cur + ' ' + word : word;
        if (width(next, size, style) <= max) { cur = next; continue; }
        if (cur) out.push(cur);
        while (width(word, size, style) > max) { let n = word.length; while (n > 1 && width(word.slice(0, n), size, style) > max) n--; out.push(word.slice(0, n)); word = word.slice(n); }
        cur = word;
      }
      if (cur) out.push(cur);
      return out;
    };

    // Kolumna zbiera wiersze {h, before, keep, ops}; flow() rozkłada je potem na strony.
    function column(x0, W, c = {}) {
      const fg = c.fg || '#000000', dim = c.dim || '#444444', hd = c.head || dark, rows = [];
      let sec = 'who';
      const text = (s, o = {}) => {
        s = clean(s).replace(/\n/g, ' '); if (!s) return;
        const size = o.size || base, style = o.style || 'normal', ind = o.indent || 0;
        wrap(s, size, style, W - ind).forEach((l, i, all) => {
          const x = o.center ? x0 + (W - width(l, size, style)) / 2 : x0 + ind, ops = [], color = o.color || fg;
          if (o.bullet && !i) ops.push({ s: '•', x: x0 + 2, size, style, color, sec, ref: o.ref });
          ops.push({ s: l, x, size, style, color, sec, ref: o.ref });
          rows.push({ h: size * (o.lead || 1.36) * loose, size, before: i ? 0 : (o.before || 0), keep: o.keep || (i === 0 && all.length > 1), ops });
        });
      };
      const space = h => rows.push({ h, before: 0, keep: true, ops: [] });
      const head = s => {
        const from = rows.length;
        text(t.caps ? s.toUpperCase() : s, { size: base * 1.22, style: 'bold', color: hd, before: base * 1.15 * t.gap, keep: true, lead: t.band ? 1.45 : 1.3, indent: t.band ? 7 : 0 });
        if (rows.length === from) return;
        if (t.rule) rows[rows.length - 1].rule = hd;
        if (t.band) for (const r of rows.slice(from)) r.band = '#e9ecf2';
        space(base * (t.band ? .45 : .32));
      };
      const bullets = (s, ref) => lines(s).forEach(l => text(l, { bullet: true, indent: base * 1.15, ref }));
      const span = e => [clean(e.from), e.now ? H.now : clean(e.to)].filter(Boolean).join(' – ');
      const entry = (e, i, name, place, ref) => {
        const when = span(e), big = { style: 'bold', size: base * 1.05 };
        // Data po prawej stronie tytułu tylko wtedy, gdy oba mieszczą się w jednej linii.
        const beside = t.right && name && when && width(name, big.size, 'bold') + width(when, base, 'normal') + 14 <= W;
        const parts = [[name, { ...big, ref: ref + '.title' }]], at = { ref: ref + '.org' }, on = { ref: ref + '.from' };
        if (t.joined) parts.push([[place, when].filter(Boolean).join(' | '), { color: '#333333', ...at }]);
        else { parts.push([place, at]); if (!beside) parts.push([when, { color: dim, ...on }]); }
        const real = parts.filter(p => p[0]), more = lines(e.desc).length;
        real.forEach(([s, o], n) => {
          text(s, { ...o, keep: n < real.length - 1 || more > 0, before: n || !i ? 0 : base * .62 * t.gap });
          if (beside && !n) rows[rows.length - 1].ops.push({ s: when, x: x0 + W - width(when, base, 'normal'), size: base, style: 'normal', color: dim, sec, ...on });
        });
        bullets(e.desc, ref + '.desc');
      };
      const entries = (list, ref) => list.map((e, n) => [e, n]).filter(([e]) => e.title || e.org || e.desc).forEach(([e, n], i) => entry(e, i, clean(e.title), [clean(e.org), clean(e.city)].filter(Boolean).join(', '), `${ref}.${n}`));
      const paragraphs = (s, ref) => clean(s).split('\n').forEach(l => text(l, { ref }));
      const draw = {
        summary: () => paragraphs(cv.summary, 'summary'),
        exp: () => entries(cv.exp, 'exp'), edu: () => entries(cv.edu, 'edu'), projects: () => entries(cv.projects, 'projects'),
        skills: () => lines(cv.skills).forEach(l => text(l, { ref: 'skills' })),
        langs: () => lines(cv.langs).forEach(l => text(l, { ref: 'langs' })),
        certs: () => bullets(cv.certs, 'certs'),
        hobby: () => text(cv.hobby, { ref: 'hobby' })
      };
      const section = id => {
        if (!shown(cv, id)) return;
        sec = id;
        const s = title(cv, id), o = own(cv, id); if (s) head(s);
        const ref = o && 'custom.' + cv.custom.indexOf(o);
        if (!o) draw[id](); else if (o.kind === 'entries') entries(o.items, ref + '.items'); else if (o.kind === 'text') paragraphs(o.text, ref + '.text'); else bullets(o.text, ref + '.text');
      };
      const rodo = () => { sec = 'rodo'; if (cv.rodo && clean(cv.rodoText)) text(cv.rodoText, { ref: 'rodoText', size: Math.max(7.5, base * .78), color: dim, before: base * 1.6 }); };
      return { rows, x0, W, text, head, space, section, rodo };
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
          for (const o of r.ops) p.ops.push({ ...o, y: y + r.size * (r.band ? 1.06 : .98) });
          y += r.h;
          if (r.rule) p.rules.push({ x: x0, w: W, y: y + 1, color: r.rule, lw: r.lw || .7 });
        }
        i = j + 1;
      }
      return { n, y };
    }

    const shape = cv.photo?.shape, picture = (x, y, s) => page(0).images.push({ x, y, s, shape, src: cv.photo.src, sec: 'who' });
    const links = lines(cv.links).map(l => l.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));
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

    if (t.kind === 'sidebar') {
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

  function pdf(cv) {
    const L = layout(cv), doc = newDoc(), H = HEADS[cv.lang] || HEADS.pl;
    doc.setProperties({ title: ['CV', clean(cv.name)].filter(Boolean).join(' '), author: clean(cv.name), subject: clean(cv.role), keywords: lines(cv.skills).join(', '), creator: 'Kreator CV' });
    doc.setLanguage(cv.lang === 'en' ? 'en-US' : cv.lang);
    L.pages.forEach((p, i) => {
      if (i) doc.addPage();
      for (const r of p.rects) { doc.setFillColor(r.color); doc.rect(r.x, r.y, r.w, r.h, 'F'); }
      for (const m of p.images) {
        doc.saveGraphicsState();
        if (m.shape === 'round') { doc.circle(m.x + m.s / 2, m.y + m.s / 2, m.s / 2, null); doc.clip(); doc.discardPath(); }
        doc.addImage(m.src, 'JPEG', m.x, m.y, m.s, m.s);
        doc.restoreGraphicsState();
      }
      for (const r of p.rules) { doc.setDrawColor(r.color); doc.setLineWidth(r.lw); doc.line(r.x, r.y, r.x + r.w, r.y); }
      for (const o of p.ops) { doc.setFont(L.font, o.style); doc.setFontSize(o.size); doc.setTextColor(o.color); doc.text(o.s, o.x, o.y); }
    });
    return { buffer: doc.output('arraybuffer'), layout: L, H };
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let clipNo = 0;
  const image = m => { const id = 'clip' + ++clipNo, r = m.s / 2;
    return (m.shape === 'round' ? `<clipPath id="${id}"><circle cx="${m.x + r}" cy="${m.y + r}" r="${r}"/></clipPath>` : '') + `<image href="${esc(m.src)}" x="${m.x}" y="${m.y}" width="${m.s}" height="${m.s}" data-sec="who"${m.shape === 'round' ? ` clip-path="url(#${id})"` : ''}/>`; };
  const svg = (L, max = 99) => L.pages.slice(0, max).map((p, i) => `<svg viewBox="0 0 ${PAGE.w} ${PAGE.h}" role="img" aria-label="Strona ${i + 1} z ${L.pages.length}" font-family="${L.font}, sans-serif" style="font-kerning:none;font-variant-ligatures:none">` +
    p.rects.map(r => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${esc(r.color)}"/>`).join('') + p.images.map(image).join('') +
    p.rules.map(r => `<path d="M${r.x} ${r.y}h${r.w}" stroke="${esc(r.color)}" stroke-width="${r.lw}"/>`).join('') +
    p.ops.map(o => `<text x="${o.x.toFixed(2)}" y="${o.y.toFixed(2)}" font-size="${o.size.toFixed(2)}" fill="${esc(o.color)}" data-sec="${esc(o.sec)}"${o.ref ? ` data-ref="${esc(o.ref)}"` : ''}${o.style === 'bold' ? ' font-weight="700"' : ''}>${esc(o.s)}</text>`).join('') + '</svg>').join('');

  const fileName = cv => 'CV_' + (clean(cv.name).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_') || 'bez_nazwiska');
  return { FONTS, shown, TPL, HEADS, layout, pdf, svg, clean, lines, has, order, title, fileName };
})();
