{
const $ = id => document.getElementById(id), KEY = 'kreator-cv-1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const COLORS = [['#000000', 'Czarny'], ['#1b3a5c', 'Granatowy'], ['#7a1f2b', 'Bordowy'], ['#1f5240', 'Ciemnozielony'], ['#0f5563', 'Morski'], ['#4b2e83', 'Fioletowy'], ['#3a3f4a', 'Grafitowy']];
// Dokument: wspólny wygląd + osobna treść dla każdego języka.
const SIZE = [8.9, 12.1]; // od 85% do 115% zwykłego tekstu
const LOOK = { tpl: 'modern', size: '10.5', color: '#1b3a5c', order: null, sample: false, photo: null };
const EMPTY = { name: '', role: '', email: '', phone: '', city: '', links: '', summary: '', exp: [{}], edu: [{}], projects: [], skills: '', langs: '', certs: '', hobby: '', titles: {}, custom: [], rodo: true, rodoText: '' };
const SAMPLE = window.CV_SAMPLE;

const BLOCKS = {
  exp: { add: 'Dodaj stanowisko', one: 'Stanowisko', f: ['Nazwa stanowiska', 'Firma'], city: 1, desc: 'Osiągnięcia i zadania', hint: 'Każda linia to osobny punkt. Zacznij od czasownika i podaj liczby.' },
  edu: { add: 'Dodaj szkołę', one: 'Szkoła', f: ['Kierunek i stopień', 'Uczelnia lub szkoła'], city: 1, desc: 'Dodatkowe informacje', hint: 'Opcjonalnie. Każda linia to osobny punkt.' },
  projects: { add: 'Dodaj projekt', one: 'Projekt', f: ['Nazwa projektu', 'Rola lub adres strony'], desc: 'Opis', hint: 'Każda linia to osobny punkt.' }
};

const FIXED = ['summary', 'exp', 'edu', 'skills', 'langs', 'certs', 'projects', 'hobby'];
const KINDS = { bullets: 'Lista punktów', text: 'Tekst', entries: 'Wpisy z datami' };
const OWN = { add: 'Dodaj wpis', one: 'Wpis', f: ['Nazwa', 'Organizacja'], city: 1, desc: 'Opis', hint: 'Każda linia to osobny punkt.' };
const ICON = { up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', grip: '<path d="M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01" stroke-width="2.6"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', off: '<path d="M4 4l16 16M9.5 5.8A9.6 9.6 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 01-2.7 3.4M6 7.600A17 17 0 002.500 12S6 18.500 12 18.500a9.400 9.400 0 004-.9"/>', chev: '<path d="M7 10l5 5 5-5"/>' };
const svgIcon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

let doc, cv, timer, last, undo, toastTimer, busy = null, target = '', tab = 'content', full = false;
const opened = new Set(['exp.0', 'edu.0', 'projects.0']), secs = new Set(['who']);
const str = (o, base) => { for (const k in base) if (typeof base[k] === 'string') o[k] = typeof o[k] === 'string' ? o[k] : base[k]; return o; };
const arr = v => Array.isArray(v) ? v.filter(e => e && typeof e === 'object') : [];
function content(d, lang) {
  const c = {}; for (const k in EMPTY) c[k] = structuredClone(d?.[k] ?? EMPTY[k]);
  str(c, EMPTY); c.exp = arr(c.exp); c.edu = arr(c.edu); c.projects = arr(c.projects); c.rodo = !!c.rodo;
  c.titles = Object.fromEntries(Object.entries(c.titles && typeof c.titles === 'object' ? c.titles : {}).filter(([k, v]) => FIXED.includes(k) && typeof v === 'string'));
  c.custom = arr(c.custom).filter(s => /^own-\w+$/.test(s.id)).map(s => ({ id: s.id, kind: KINDS[s.kind] ? s.kind : 'bullets', title: String(s.title ?? ''), text: String(s.text ?? ''), items: arr(s.items) }));
  if (d?.rodoText === undefined) c.rodoText = CV.HEADS[lang].rodo;
  return c;
}
const JPG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, num = (v, a, b, d) => typeof v === 'number' && v >= a && v <= b ? v : d;
const photo = p => p && JPG.test(p.src) && JPG.test(p.out) ? { src: p.src, out: p.out, x: num(p.x, 0, 1, .5), y: num(p.y, 0, 1, .5), z: num(p.z, 1, 4, 1), shape: p.shape === 'square' ? 'square' : 'round', on: p.on !== false } : null;
// Wynik porównania z ofertą, zapisany razem z CV.
const STATES = ['yes', 'part', 'no'];
function job(j) {
  const r = j?.result, items = arr(r?.items).filter(x => typeof x.text === 'string' && STATES.includes(x.status)).map(x => ({ text: x.text, nice: !!x.nice, status: x.status, quote: String(x.quote ?? ''), why: String(x.why ?? '') }));
  return { ad: String(j?.ad ?? '').slice(0, 12000), result: items.length && r.score >= 0 && r.score <= 100 ? { score: Math.round(r.score), items, sig: String(r.sig ?? '') } : null };
}
function fill(d) {
  // Przykład zapisany przed zmianą miał zmyśloną osobę.
  if (d?.sample && /Anna Przykładowa/.test(d.name || d.vers?.pl?.name || '')) d = JSON.parse(JSON.stringify(d).replaceAll('Anna Przykładowa', 'Imię Nazwisko').replaceAll('anna.przykladowa', 'imie.nazwisko').replaceAll('anna-przykladowa', 'imie-nazwisko'));
  // Zapis z pierwszej wersji kreatora miał jeden język i treść na najwyższym poziomie.
  if (d?.v !== 2) d = { ...d, cur: d?.lang, vers: { [CV.HEADS[d?.lang] ? d.lang : 'pl']: d } };
  const vers = {}; for (const l in CV.HEADS) if (d.vers?.[l]) vers[l] = content(d.vers[l], l);
  if (!Object.keys(vers).length) vers.pl = content(null, 'pl');
  return { v: 2, tpl: CV.TPL[d.tpl] ? d.tpl : LOOK.tpl, size: d.size >= SIZE[0] && d.size <= SIZE[1] ? String(d.size) : LOOK.size, color: /^#[0-9a-f]{6}$/i.test(d.color) ? d.color.toLowerCase() : LOOK.color,
    font: CV.FONTS.includes(d.font) ? d.font : null, lead: num(d.lead, .85, 1.3, 1), margin: num(d.margin, 10, 22, null), hidden: Array.isArray(d.hidden) ? d.hidden.filter(x => typeof x === 'string') : [],
    order: Array.isArray(d.order) ? d.order.filter(x => typeof x === 'string') : null, sample: !!d.sample, photo: photo(d.photo), job: job(d.job), cur: vers[d.cur] ? d.cur : Object.keys(vers)[0], vers };
}
// Szablon z rysunkiem ma własny kolor i przykładową treść. Treść podmienia się tylko wtedy, gdy przykład jest nietknięty.
const inkFor = k => { const T = CV.TPL[k], now = CV.TPL[doc.tpl]; return T.draw ? T.ink : now.draw && doc.color === now.ink ? LOOK.color : doc.color; };
const sampleFor = k => fill(CV.TPL[k].sample || SAMPLE), pristine = () => doc.sample && [SAMPLE, ...Object.values(CV.TPL).map(t => t.sample)].some(s => s && JSON.stringify(fill(s).vers) === JSON.stringify(doc.vers));
function pick(k) { const own = pristine() && sampleFor(k); doc.color = inkFor(k); doc.tpl = k; if (own) Object.assign(doc, { vers: own.vers, cur: own.cur }); moreFonts(); }
// Kroje szablonów branżowych są duże, więc wczytują się dopiero, gdy są potrzebne.
const useFonts = keys => Promise.all(keys.map(key => { const [fam, st] = key.split('-'), f = new FontFace(fam, Uint8Array.from(atob(CV_FONTS[key]), c => c.charCodeAt(0)), { weight: st === 'Bold' ? '700' : '400' }); document.fonts.add(f); return f.load(); }));
let extra; function moreFonts() {
  if (!CV.TPL[doc.tpl].draw && tab !== 'look') return Promise.resolve();
  return extra ??= new Promise((ok, no) => { const had = new Set(Object.keys(CV_FONTS)), s = document.createElement('script'); s.src = '/fonts-more.js'; s.onload = () => useFonts(Object.keys(CV_FONTS).filter(k => !had.has(k))).then(ok, no); s.onerror = no; document.head.append(s); }).then(() => render()).catch(() => { extra = null; toast('Nie udało się wczytać krojów pisma tego szablonu. Sprawdź połączenie.'); });
}
// cv to widok na bieżącą wersję językową, z którego korzysta silnik PDF.
const flat = (tpl = doc.tpl, own) => ({ ...(own ? own.vers[own.cur] : doc.vers[doc.cur]), tpl, size: doc.size, color: tpl === doc.tpl ? doc.color : inkFor(tpl), order: doc.order, font: doc.font, lead: doc.lead, margin: doc.margin, hidden: doc.hidden, lang: doc.cur, photo: doc.photo?.on ? { src: doc.photo.out, shape: doc.photo.shape } : null });
const langName = l => CV.HEADS[l].lang;

// Formularz. Każda część CV to karta: otwierasz ją, przeciągasz i ukrywasz.
const get = path => path.split('.').reduce((o, k) => o?.[k], doc.vers[doc.cur]);
const inp = (path, label, o = {}) => {
  const v = get(path), id = path.replace(/\./g, '-');
  const at = `id="${id}" data-p="${path}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.off ? ' disabled' : ''}${o.date ? ' data-date inputmode="numeric"' : ''}`;
  return `<label class="${o.wide ? 'wide' : ''}">${label}${o.rows ? `<textarea ${at} rows="${o.rows}">${esc(v)}</textarea>` : `<input ${at} type="${o.type || 'text'}" value="${esc(v)}">`}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
};
const choice = (act, list, val, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, n]) => `<button type="button" data-do="${act}" data-k="${v}" aria-pressed="${v === val}">${n}</button>`).join('')}</div>`;
const icon = (act, k, i, label, pic = act) => `<button type="button" class="icon" data-do="${act}" data-k="${k}" data-i="${i}" aria-label="${esc(label)}" title="${esc(label)}">${svgIcon(pic)}</button>`;
const grip = (k, i, name) => `<button type="button" class="icon grip" data-grip="${k}" data-i="${i}" aria-label="Przenieś: ${esc(name)}. Przeciągnij albo użyj strzałek w górę i w dół." title="Przeciągnij, żeby przenieść">${svgIcon('grip')}</button>`;
const itemName = (e, b, i) => e.title?.trim() || e.org?.trim() || `${b.one} ${i + 1}`;
const itemInfo = e => [e.title?.trim() && e.org?.trim(), [e.from?.trim(), e.now ? 'obecnie' : e.to?.trim()].filter(Boolean).join(' – ')].filter(Boolean).join(', ');
const entries = (k, b) => { const list = get(k), id = k.replace(/\./g, '-'); return `<div class="items" data-sort="${k}">` + list.map((e, i) => { const n = itemName(e, b, i), open = opened.has(`${k}.${i}`); return `<div class="item fold${open ? ' open' : ''}" data-item="${k}.${i}">
    <div class="head">${list.length > 1 ? grip(k, i, n) : ''}<button type="button" class="open" data-do="item" data-k="${k}.${i}" aria-expanded="${open}"><span><b>${esc(n)}</b><small>${esc(itemInfo(e))}</small></span>${svgIcon('chev')}</button>${icon('del', k, i, `Usuń: ${n}`)}</div>
    <div class="slide"${open ? '' : ' inert'}><div><div class="body"><div class="grid">${inp(`${k}.${i}.title`, b.f[0], { wide: 1 })}${inp(`${k}.${i}.org`, b.f[1], { wide: !b.city })}${b.city ? inp(`${k}.${i}.city`, 'Miasto') : ''}</div>
    <div class="dates">${inp(`${k}.${i}.from`, 'Od', { ph: 'MM.RRRR', date: 1 })}${inp(`${k}.${i}.to`, 'Do', { ph: 'MM.RRRR', date: 1, off: e.now })}<label class="check"><input type="checkbox" id="${id}-${i}-now" data-p="${k}.${i}.now" ${e.now ? 'checked' : ''}>Trwa nadal</label></div>
    ${inp(`${k}.${i}.desc`, b.desc, { rows: k === 'exp' ? 5 : 3, hint: b.hint })}</div></div></div></div>`; }).join('') + `</div><button type="button" class="add" data-do="add" data-k="${k}">+ ${b.add}</button>`; };
const FIELD = {
  summary: () => inp('summary', 'O Tobie w 2–4 zdaniach', { rows: 6, hint: 'Użyj nazw stanowisk i narzędzi z ogłoszenia, o ile pasują do Twojego doświadczenia.' }),
  exp: () => entries('exp', BLOCKS.exp), edu: () => entries('edu', BLOCKS.edu), projects: () => entries('projects', BLOCKS.projects),
  skills: () => inp('skills', 'Umiejętności', { rows: 6, hint: 'Każda linia osobno, najlepiej „Kategoria: umiejętność, umiejętność”.' }),
  langs: () => inp('langs', 'Języki obce', { rows: 3, hint: 'Po jednym w linii, na przykład „Angielski: C1”.' }),
  certs: () => inp('certs', 'Certyfikaty i szkolenia', { rows: 4, hint: 'Po jednym w linii.' }),
  hobby: () => inp('hobby', 'Zainteresowania', { rows: 3 })
};
const ownAt = id => cv.custom.findIndex(c => c.id === id);
const secName = id => CV.title(cv, id) || 'Sekcja bez tytułu';
// Nazwy w kreatorze są po polsku także wtedy, gdy CV jest w innym języku.
const navName = id => id === 'who' ? 'Dane kontaktowe i zdjęcie' : id === 'rodo' ? 'Zgoda RODO' : ownAt(id) >= 0 ? secName(id) : cv.titles[id]?.trim() || CV.HEADS.pl[id];
const lineCount = s => s.split('\n').filter(l => l.trim()).length;
function secInfo(id) {
  if (doc.hidden.includes(id)) return 'ukryta w CV';
  if (id === 'who') return [cv.name.trim(), cv.role.trim()].filter(Boolean).join(', ') || 'zacznij tutaj';
  if (id === 'rodo') return cv.rodo ? 'dodana na końcu CV' : 'wyłączona';
  const o = cv.custom[ownAt(id)], v = o ? (o.kind === 'entries' ? o.items : o.text) : cv[id];
  if (!CV.has(cv, id)) return 'pusta, nie trafi do CV';
  if (Array.isArray(v)) { const n = v.filter(e => e.title || e.org || e.desc).length; return `${n} ${many(n, 'wpis', 'wpisy', 'wpisów')}`; }
  if (id === 'summary' || o?.kind === 'text') return v.trim().slice(0, 200);
  const n = lineCount(v); return `${n} ${many(n, 'pozycja', 'pozycje', 'pozycji')}`;
}
function photoBox() {
  const p = doc.photo;
  if (!p) return `<div id="drop" class="drop"><p><b>Zdjęcie</b> <small>Opcjonalne. Przeciągnij plik tutaj albo wybierz z komputera.</small></p><button type="button" data-do="photo">Dodaj zdjęcie</button></div>`;
  const range = (k, label, min, max) => `<label>${label}<input type="range" data-photo="${k}" min="${min}" max="${max}" step="0.01" value="${p[k]}"></label>`;
  return `<div id="drop" class="photo"><div><img id="face" src="${p.out}" alt="Twoje zdjęcie po wykadrowaniu" class="${p.shape}" width="120" height="120" draggable="false"><small>Przeciągnij, żeby przesunąć</small></div>
    <div class="body">${range('z', 'Powiększenie', 1, 4)}<div class="grid">${range('x', 'W poziomie', 0, 1)}${range('y', 'W pionie', 0, 1)}</div>
    <div class="row">${choice('shape', [['round', 'Okrągłe'], ['square', 'Kwadratowe']], p.shape, 'Kształt zdjęcia')}<label class="check"><input type="checkbox" id="photo-on" ${p.on ? 'checked' : ''}>Pokaż w CV</label></div>
    <div class="row"><button type="button" data-do="photo">Zmień</button><button type="button" data-do="unphoto">Usuń</button></div></div></div>`;
}
const PRESET = [['Wolontariat', 'entries'], ['Publikacje', 'bullets'], ['Nagrody', 'bullets'], ['Kursy', 'bullets'], ['Inna lista', 'bullets'], ['Inny tekst', 'text'], ['Inne wpisy z datami', 'entries']];
function secBody(id) {
  if (id === 'who') return `${photoBox()}<div class="grid">${inp('name', 'Imię i nazwisko', { auto: 'name' })}${inp('role', 'Stanowisko', { auto: 'organization-title', ph: 'To, na które aplikujesz' })}${inp('email', 'E-mail', { type: 'email', auto: 'email' })}${inp('phone', 'Telefon', { type: 'tel', auto: 'tel' })}${inp('city', 'Miasto', { wide: 1 })}${inp('links', 'Linki', { rows: 2, hint: 'LinkedIn, GitHub lub portfolio, po jednym w linii.', wide: 1 })}</div>`;
  if (id === 'rodo') return `<label class="check"><input type="checkbox" id="klauzula-tak" data-p="rodo" ${cv.rodo ? 'checked' : ''}>Dodaj klauzulę na końcu CV</label><div id="klauzula" ${cv.rodo ? '' : 'hidden'}>${inp('rodoText', 'Treść klauzuli', { rows: 4, hint: 'Jeśli ogłoszenie podaje własną treść zgody, wklej ją tutaj.' })}</div>`;
  const at = ownAt(id), s = cv.custom[at];
  if (s) return inp(`custom.${at}.title`, 'Tytuł sekcji', { ph: 'Na przykład: Wolontariat' }) + (s.kind === 'entries' ? entries(`custom.${at}.items`, OWN) : inp(`custom.${at}.text`, 'Treść', { rows: 5, hint: s.kind === 'text' ? 'Każda linia to osobny akapit.' : 'Każda linia to osobny punkt.' })) + `<div><button type="button" class="quiet" data-do="s-del" data-k="${id}">Usuń tę sekcję</button></div>`;
  return FIELD[id]() + inp(`titles.${id}`, 'Tytuł sekcji w CV', { ph: CV.HEADS[doc.cur][id], hint: 'Puste pole oznacza tytuł standardowy, który systemy ATS rozpoznają najlepiej.' });
}
const card = (id, i) => { const open = secs.has(id), fixed = i === undefined, off = doc.hidden.includes(id), n = navName(id); return `<section class="card fold${open ? ' open' : ''}${off ? ' off' : ''}" data-card="${id}">
  <div class="head">${fixed ? '<span class="icon"></span>' : grip('secs', i, n)}<button type="button" class="open" data-do="sec" data-k="${id}" aria-expanded="${open}"><span><b>${esc(n)}</b><small>${esc(secInfo(id))}</small></span>${svgIcon('chev')}</button>${fixed ? '' : icon('hide', id, 0, off ? `Pokaż w CV: ${n}` : `Ukryj w CV: ${n}`, off ? 'off' : 'eye')}</div>
  <div class="slide"${open ? '' : ' inert'}><div><div class="body">${secBody(id)}</div></div></div></section>`; };

const tile = ([id, t]) => `<button type="button" data-do="tpl" data-k="${id}" aria-pressed="${doc.tpl === id}" title="${t.note}"><i></i><span>${t.name}${t.trade ? `<small>${t.ats ? 'Pod ATS' : 'Dwie kolumny'}</small>` : ''}</span></button>`;
const FONT = [['', 'Z szablonu'], ['Carlito', 'Miękka'], ['LiberationSans', 'Prosta'], ['LiberationSerif', 'Szeryfowa']];
const mm = () => doc.margin ?? Math.round(CV.TPL[doc.tpl].margin / 2.8346);
const PANEL = {
  content: () => `${doc.sample ? '<div class="info row"><span>To przykładowa treść. Kliknij dowolny fragment CV, żeby zobaczyć, jak działa edycja.</span><div class="row"><button type="button" class="main" data-do="take">Wgraj swoje CV</button><button type="button" data-do="clear">Zacznij od pustego</button></div></div>' : ''}
    ${card('who')}<div class="cards" data-sort="secs">${CV.order(cv).map(card).join('')}</div>${card('rodo')}
    <div id="newsec"><b>Dodaj sekcję</b><div class="row">${PRESET.map(([n, k], i) => `<button type="button" data-do="own" data-k="${k}" data-i="${i}">${n}</button>`).join('')}</div></div>`,
  look: () => `<h2>Szablon</h2><h3>Pod systemy ATS</h3><div class="tpls">${Object.entries(CV.TPL).filter(e => e[1].ats && !e[1].trade).map(tile).join('')}</div>
    <h3>Dla branż</h3><small>Wygląd dobrany do zawodu, po trzy na branżę. Na portale rekrutacyjne wybierz te z podpisem „Pod ATS”.</small>${[...new Set(Object.values(CV.TPL).map(t => t.trade).filter(Boolean))].map(n => `<h4>${n}</h4><div class="tpls">${Object.entries(CV.TPL).filter(e => e[1].trade === n).map(tile).join('')}</div>`).join('')}
    <h3>Dwukolumnowe</h3><small>Na maila i do wydruku. Na portalach rekrutacyjnych lepiej użyć szablonu pod ATS.</small><div class="tpls">${Object.entries(CV.TPL).filter(e => !e[1].ats && !e[1].trade).map(tile).join('')}</div>
    <hr><h2>Kolor</h2><div id="colors" role="group" aria-label="Kolor">${[...(CV.TPL[doc.tpl].draw ? [[CV.TPL[doc.tpl].ink, 'Kolor szablonu']] : []), ...COLORS].map(([v, n]) => `<button type="button" data-do="color" data-k="${v}" aria-pressed="${doc.color === v}" aria-label="${n}" title="${n}"><i style="background:${v}"></i></button>`).join('')}<label title="Własny kolor"><input type="color" id="ink" value="${doc.color}"><span>Własny</span></label></div>
    <hr><h2>Tekst i odstępy</h2><div class="field"><b>Czcionka</b>${choice('font', FONT, doc.font || '', 'Czcionka')}</div>
    <label class="slider">Wielkość tekstu <output>${Math.round(doc.size / .105)}%</output><input type="range" data-look="size" min="85" max="115" step="1" value="${Math.round(doc.size / .105)}"></label>
    <label class="slider">Odstępy między wierszami <output>${Math.round(doc.lead * 100)}%</output><input type="range" data-look="lead" min="85" max="130" step="1" value="${Math.round(doc.lead * 100)}"></label>
    <label class="slider">Marginesy <output>${mm()} mm</output><input type="range" data-look="margin" min="10" max="22" step="1" value="${mm()}"></label>
    <div class="row"><button type="button" data-do="squeeze">Zmieść na jednej stronie</button><button type="button" class="quiet" data-do="relook">Przywróć ustawienia szablonu</button></div>`,
  check: () => `<h2>Analiza CV</h2><p>Sprawdzam na bieżąco proste rzeczy, na które patrzą rekruterzy i systemy ATS. Bez AI, w Twojej przeglądarce.</p><div id="review"></div>
    <hr><h2>Co odczyta system ATS</h2><p>Tekst wyciągnięty z gotowego pliku PDF. Każdy system ma własny odczyt, więc to test pliku, a nie gwarancja wyniku.</p><p id="pdfok" role="status">Czytam plik…</p><pre id="raw" tabindex="0" aria-label="Tekst odczytany z PDF"></pre><div class="row"><button type="button" data-do="copytext">Kopiuj tekst</button><small>Przydatne, gdy portal każe wkleić CV do formularza.</small></div>`,
  offer: () => jobPanel(),
  langs: () => { const have = Object.keys(doc.vers); return `<h2>Języki CV</h2><p>Każda wersja ma własną treść. Szablon, kolor i zdjęcie są wspólne.</p>
    <div class="list">${have.map(l => `<div><button type="button" class="open" data-do="lang" data-k="${l}" aria-pressed="${l === doc.cur}"><b>${langName(l)}</b><small>${l === doc.cur ? 'otwarta' : 'otwórz'}</small></button>${have.length > 1 ? icon('dellang', l, 0, `Usuń wersję: ${langName(l)}`, 'del') : ''}</div>`).join('')}</div>
    <hr><h3>Dodaj wersję na podstawie: ${langName(doc.cur).toLowerCase()}</h3>
    <label>Nowy język<select id="target">${Object.keys(CV.HEADS).filter(l => l !== doc.cur).map(l => `<option value="${l}"${l === target ? ' selected' : ''}>${langName(l)}${doc.vers[l] ? ' (zastąpi obecną wersję)' : ''}</option>`).join('')}</select></label>
    <small id="how"></small><div id="prog" hidden><p id="progtext" role="status"></p><progress id="bar" max="1"></progress></div>
    <div class="row"><button type="button" class="main" id="translate" data-do="translate" disabled>Przetłumacz CV</button><button type="button" data-do="copy">Skopiuj bez tłumaczenia</button></div>`; }
};
const thumbs = () => { const list = document.querySelectorAll('.tpls button'), fresh = list.length && pristine(); for (const b of list) b.firstElementChild.innerHTML = CV.svg(CV.layout(flat(b.dataset.k, fresh && sampleFor(b.dataset.k))), 1).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"'); };

function form() {
  cv = flat(); const box = $('panel'), at = box.scrollTop;
  if (!CV.HEADS[target] || target === doc.cur) target = Object.keys(CV.HEADS).find(l => l !== doc.cur && !doc.vers[l]) || Object.keys(CV.HEADS).find(l => l !== doc.cur);
  box.innerHTML = (offer ? '<div class="info row"><span>W tej przeglądarce jest CV zapisane bez konta.</span><button type="button" data-do="take">Przenieś na konto</button><button type="button" class="quiet" data-do="leave">Nie teraz</button></div>' : '') + PANEL[tab]();
  box.scrollTop = at; document.body.dataset.tab = tab;
  for (const b of document.querySelectorAll('[data-tab-to]')) b.setAttribute('aria-pressed', b.dataset.tabTo === tab);
  $('langname').textContent = langName(doc.cur); $('docname').value = cvs.find(c => c.id === cvId)?.name ?? ''; fileMenu(); tools();
  thumbs(); engineInfo(); showBusy(); if (tab === 'offer') matchInfo(); if (tab === 'check') { showReview(); audit(); }
}
function openTab(t) { tab = t; if (t === 'look') moreFonts(); if (document.body.dataset.view === 'page') view('edit'); form(); $('panel').scrollTop = 0; }
function fold(el, on, set, key) { on ? set.add(key) : set.delete(key); el.classList.toggle('open', on); el.querySelector('.open').setAttribute('aria-expanded', on); el.querySelector('.slide').inert = !on; }
// Otwiera pole, do którego należy kliknięty fragment CV albo uwaga z analizy.
function reveal(id, ref) {
  const m = ref?.match(/^((?:custom\.\d+\.items|exp|edu|projects)\.\d+)\./); if (m) opened.add(m[1]);
  if (!secs.has(id)) { secs.clear(); secs.add(id); }
  tab = 'content'; view('edit'); form();
  const el = $('panel').querySelector(`[data-card="${id}"]`); if (!el) return;
  const f = (ref && el.querySelector(`[data-p="${ref}"]`)) || el.querySelector('.open');
  const spot = (f.closest('label') || el).getBoundingClientRect(), box = $('panel').getBoundingClientRect();
  $('panel').scrollTop += spot.top - box.top - Math.min(140, box.height * .25); f.focus({ preventScroll: true });
  const l = f.closest('label'); if (l) { l.classList.remove('flash'); void l.offsetWidth; l.classList.add('flash'); }
}
function fileMenu() {
  $('cvlist').innerHTML = cvs.map(c => `<button type="button" role="menuitemradio" aria-checked="${c.id === cvId}" data-file="open" data-k="${c.id}">${esc(c.name)}</button>`).join('');
  $('dropcv').hidden = cvId === 'main' && !(acct && cvs.length > 1);
  $('where').textContent = acct ? `Zapisane na koncie ${acct}.` : 'Zapisane tylko w tej przeglądarce.';
}

// Zdjęcie: oryginał zmniejszony do 1000 px i wykadrowany kwadrat, który trafia do CV.
let pic = null;
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const jpeg = (w, h, paint, q) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); paint(g); return c.toDataURL('image/jpeg', q); };
async function crop() {
  const p = doc.photo; if (!p) return;
  if (pic?.src !== p.src) { const img = await loadImg(p.src); pic = { src: p.src, img }; if (doc.photo !== p) return; }
  const { img } = pic, s = Math.min(img.width, img.height) / p.z;
  p.out = jpeg(440, 440, g => g.drawImage(img, (img.width - s) * p.x, (img.height - s) * p.y, s, s, 0, 0, 440, 440), .88);
  if ($('face')) $('face').src = p.out;
  soon();
}
async function addPhoto(file) {
  if (!file) return;
  const url = URL.createObjectURL(file), mine = doc, prev = doc.photo;
  try {
    const img = await loadImg(url), k = Math.min(1, 1000 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
    if (doc !== mine) return;
    const src = jpeg(w, h, g => g.drawImage(img, 0, 0, w, h), .85);
    doc.photo = { src, out: src, x: .5, y: h > w ? .2 : .5, z: 1, shape: prev?.shape || 'round', on: true };
    await crop(); form();
    toast('Dodano zdjęcie.', () => { doc.photo = prev; form(); soon(); });
  } catch { toast('Nie udało się otworzyć zdjęcia. Użyj pliku JPG, PNG lub WebP.'); }
  finally { URL.revokeObjectURL(url); }
}

// Porównanie CV z ogłoszeniem. Liczy je model na serwerze, dla zalogowanych.
let svc = null, run = null, trace = null; // trace: przebieg porównania, serwer wysyła go tylko administratorowi
const WAIT = 1500;
const cvText = () => { const c = doc.vers[doc.cur], on = id => !doc.hidden.includes(id), txt = k => on(k) ? c[k] : '', pick = k => !on(k) ? [] : c[k].map(e => ({ title: e.title, org: e.org, from: e.from, to: e.now ? 'obecnie' : e.to, desc: e.desc })).filter(e => e.title || e.org || e.desc);
  return { role: c.role, summary: txt('summary'), skills: txt('skills'), certs: txt('certs'), langs: txt('langs'), exp: pick('exp'), edu: pick('edu'), projects: pick('projects'), other: [txt('hobby'), ...c.custom.filter(x => on(x.id)).flatMap(x => [x.title, x.kind === 'entries' ? x.items.map(e => [e.title, e.org, e.desc].filter(Boolean).join(', ')).join('\n') : x.text])].filter(Boolean).join('\n') }; };
const sign = () => { let h = 0; for (const ch of JSON.stringify(cvText()) + doc.job.ad.trim()) h = Math.imul(h, 31) + ch.charCodeAt(0) | 0; return String(h); };
const many = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
async function matchInfo() {
  if (acct) svc = await api('GET', '/api/match').then(r => r.ok ? r.data : null);
  showRun();
}
function showRun() {
  const b = $('match'); if (!b) return;
  $('run').hidden = !run; b.disabled = !!run || !svc?.on || !svc.left; $('posting').readOnly = !!run;
  $('matchnote').textContent = svc && !svc.on ? 'Sprawdzanie jest teraz wyłączone na tym serwerze.' : svc && !svc.left ? `Wykorzystano dzisiejszy limit (${svc.max}). Wróć jutro.` : svc ? `Zostało dziś: ${svc.left} z ${svc.max}. Zwykle trwa to od jednej do trzech minut.` : '';
  const how = $('how'); if (how) { how.hidden = !trace?.length; if (trace?.length) { const l = $('howlist'), rows = trace.filter(s => s.kind !== 'end'); if (l.children.length > rows.length) l.innerHTML = ''; l.insertAdjacentHTML('beforeend', rows.slice(l.children.length).map(traceRow).join('')); $('howsum').textContent = traceSum(); } }
  if (run) { $('runtext').textContent = run.text + '…'; if (run.part) $('runbar').value = run.part; else $('runbar').removeAttribute('value'); }
}
const sec = ms => (ms / 1000).toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';
const WHO = { code: 'Kod odczytał listę z ogłoszenia', level: 'Kod porównał poziomy językowe', words: 'Kod znalazł te same słowa w CV', qwen: 'Qwen' }, SAID = { yes: 'tak', part: 'częściowo', no: 'nie' };
function traceRow(s) {
  const head = s.kind === 'wake' ? 'Uruchomienie modelu' : s.kind === 'needs' ? `Wymagania w ogłoszeniu: ${s.count}` : s.need, by = s.kind === 'wake' ? sec(s.ms) : WHO[s.by] + (s.ms != null ? `, ${sec(s.ms)}` : '');
  return `<li><b>${esc(head)}</b>${s.status ? `<em>${SAID[s.status]}</em>` : ''}<span>${esc(by)}</span>${s.raw !== undefined ? `<details><summary>Pytanie i odpowiedź modelu</summary><pre>${esc(s.question)}</pre><pre>${esc(JSON.stringify(s.raw, null, 1))}</pre></details>` : ''}${s.facts ? `<details><summary>CV w postaci, którą czyta model</summary><pre>${esc(s.facts)}</pre></details>` : ''}</li>`;
}
function traceSum() {
  const q = trace.filter(s => s.by === 'qwen'), end = trace.find(s => s.kind === 'end'), all = q.reduce((a, s) => a + s.ms, 0);
  return [q.length ? `Pytania do Qwena: ${q.length}, średnio ${sec(all / q.length)} na jedno.` : 'Na razie bez pytań do Qwena.', end ? `Całość trwała ${sec(end.ms)}.` : ''].join(' ');
}
const MATCHFAIL = { needs: 'Nie widzę wymagań w tym ogłoszeniu. Sprawdź, czy wklejono całą treść.', ad: 'Wklej całe ogłoszenie: od 80 do 12 000 znaków.', cv: 'Najpierw uzupełnij CV: doświadczenie, wykształcenie lub umiejętności.', busy: 'Dużo osób sprawdza teraz CV. Spróbuj ponownie za kilka minut.', active: 'Poprzednie sprawdzanie jeszcze trwa. Poczekaj, aż się skończy.', day: 'Wykorzystano dzisiejszy limit sprawdzeń. Wróć jutro.', slow: 'Sprawdzanie trwało zbyt długo. Spróbuj ponownie za chwilę.', login: 'Sesja wygasła. Zaloguj się ponownie.', net: 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.', none: 'Serwer uruchomił się ponownie i przerwał sprawdzanie. Spróbuj jeszcze raz.' };
async function checkMatch() {
  if (run) return;
  if (doc.job.ad.trim().length < 80) { $('posting').focus(); return toast(MATCHFAIL.ad); }
  const from = cvId, lang = doc.cur, sig = sign(), mine = run = { text: 'Wysyłam', part: 0 }; trace = null; showRun();
  let r = await api('POST', '/api/match', { cv: cvText(), ad: doc.job.ad }), out, error = r.error;
  if (r.ok) {
    mine.id = r.data.id; let miss = 0;
    while (!out && !error) {
      await new Promise(ok => setTimeout(ok, WAIT));
      if (mine.stop) { error = 'stop'; break; }
      r = await api('GET', '/api/match/' + mine.id);
      if (!r.ok) { if (r.error === 'net' && ++miss < 8) continue; error = r.error; break; }
      miss = 0; const j = r.data; if (j.trace && j.trace.length !== trace?.length) trace = j.trace;
      if (j.state === 'done') out = j.result; else if (j.state === 'fail') error = j.error; else { mine.text = j.ahead ? `Czekam w kolejce, przed Tobą: ${j.ahead}` : j.text; mine.part = j.part; showRun(); }
    }
  }
  run = null; matchInfo();
  if (error) return error === 'stop' ? toast('Przerwano.') : toast(MATCHFAIL[error] || 'Sprawdzanie się nie udało. Spróbuj ponownie.');
  if (cvId !== from || doc.cur !== lang) return toast('W międzyczasie otwarto inne CV, więc wynik pominięto.');
  doc.job = job({ ad: doc.job.ad, result: { ...out, sig } }); form(); soon(); $('score')?.focus();
}
function jobPanel() {
  const r = doc.job.result, of = st => r.items.filter(x => x.status === st).sort((a, b) => a.nice - b.nice), have = r && of('yes').length;
  const row = x => `<li><b>${esc(x.text)}</b>${x.nice ? '<em>mile widziane</em>' : ''}${x.why ? `<span>${esc(x.why)}</span>` : ''}${x.quote ? `<small>W CV: „${esc(x.quote)}”</small>` : ''}</li>`;
  const group = (st, name) => { const l = of(st); return l.length ? `<section class="needs ${st}"><h3>${name} <span>${l.length}</span></h3><ul>${l.map(row).join('')}</ul></section>` : ''; };
  const result = r ? `<div class="score" id="score" tabindex="-1"><p><b>${r.score}%</b> dopasowania</p><div class="meter" aria-hidden="true"><i class="yes" style="flex:${have}"></i><i class="part" style="flex:${of('part').length}"></i><i class="no" style="flex:${of('no').length}"></i></div>
    <p>${have === r.items.length ? 'Twoje CV pokazuje wszystko, czego chce ta oferta.' : `Twoje CV pokazuje ${have} z ${r.items.length} ${many(r.items.length, 'wymagania', 'wymagań', 'wymagań')}.`}</p><small>Obowiązkowe wymagania liczą się podwójnie, spełnione częściowo dają połowę punktów. To wskazówka, a nie ocena rekrutera.</small></div>
    ${r.sig !== sign() ? '<p class="info">CV lub ogłoszenie zmieniło się od tego wyniku. Sprawdź ponownie, żeby zobaczyć aktualny procent.</p>' : ''}
    ${group('no', 'Tego brakuje w CV')}${group('part', 'Jest tylko częściowo')}${group('yes', 'To już widać')}
    ${have < r.items.length ? '<p>Masz coś z tej listy? Dopisz to w odpowiedniej sekcji i sprawdź ponownie. Nie dopisuj rzeczy, których nie umiesz, bo wyjdą na rozmowie.</p>' : ''}<small>AI może się pomylić. Gdy coś się nie zgadza, zaufaj sobie.</small><hr>` : '';
  if (!acct) return `<h2>Sprawdź CV pod ofertę</h2><p>Wklejasz ogłoszenie i dostajesz procent dopasowania oraz prostą listę: czego brakuje, co jest częściowo i co już widać w CV.</p><div class="box"><b>Do tego potrzebne jest darmowe konto</b><p>Ofertę porównuje z CV model Qwen na naszym serwerze. CV, które masz teraz w przeglądarce, przeniesiesz na konto jednym kliknięciem.</p><div class="row"><a class="btn main" href="/konto#rejestracja">Załóż konto</a><a class="btn" href="/konto#logowanie">Zaloguj się</a></div></div>`;
  return `<h2>Sprawdź CV pod ofertę</h2>${result}<label>Treść ogłoszenia<small>Wklej całość, najlepiej razem z listą wymagań.</small><textarea id="posting" rows="${r ? 5 : 12}" maxlength="12000">${esc(doc.job.ad)}</textarea></label>
    ${doc.sample ? '<p class="info">Najpierw wpisz swoje dane. Teraz w formularzu jest przykładowa treść.</p>' : ''}
    <div id="run" hidden><p id="runtext" role="status"></p><progress id="runbar" max="1"></progress><button type="button" data-do="stop">Przerwij</button></div>
    <div class="row"><button type="button" class="main" id="match" data-do="match" disabled>${r ? 'Sprawdź ponownie' : 'Sprawdź dopasowanie'}</button><small id="matchnote"></small></div>
    <section class="how" id="how" hidden><h3>Jak to policzono</h3><p id="howsum"></p><ol id="howlist"></ol><small>Widzisz to tylko Ty, jako administrator. Przebieg zniknie po odświeżeniu strony.</small></section>
    <small>Treść CV bez imienia, kontaktu i zdjęcia przeczyta model Qwen na naszym serwerze. Wynik zapisze się razem z CV.</small>
    <hr><div class="row"><button type="button" data-do="dupe">Zrób kopię CV pod tę ofertę</button></div>`;
}

// Bez konta: CV w tej przeglądarce. Z kontem: na serwerze, a w przeglądarce nic nie zostaje.
const INDEX = KEY + '-list', slot = id => id === 'main' ? KEY : KEY + '-' + id;
let acct = null, offer = false, cvId = 'main', cvs = [{ id: 'main', name: 'Główne CV' }];
async function api(method, path, body) {
  try { const r = await fetch(path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }), data = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, data, error: r.ok ? undefined : data.error || 'server' }; }
  catch { return { ok: false, status: 0, data: {}, error: 'net' }; }
}
const saveIndex = () => { if (acct) return true; try { localStorage.setItem(INDEX, JSON.stringify({ cur: cvId, main: cvs.find(c => c.id === 'main')?.name, list: cvs.map(({ id, name }) => ({ id, name })) })); return true; } catch { return false; } };
const readLocal = id => { try { return JSON.parse(localStorage.getItem(slot(id))); } catch { return null; } };
const localList = () => { let ix; try { ix = JSON.parse(localStorage.getItem(INDEX)); } catch {} return { cur: ix?.cur, main: typeof ix?.main === 'string' && ix.main ? ix.main.slice(0, 80) : 'Główne CV', list: arr(ix?.list).filter(c => /^j\w+$/.test(c.id) && readLocal(c.id)).map(c => ({ id: c.id, name: String(c.name ?? '') })) }; };

// Zapis na koncie: ostatnia wersja każdego CV czeka w kolejce, aż serwer ją potwierdzi.
const waiting = new Map(); let pushing = false, pushTimer, retry = 0;
const status = (text, bad) => { $('state').textContent = text; $('state').className = bad ? 'bad' : ''; };
function queue(id, data) { const c = cvs.find(c => c.id === id); if (!c) return; waiting.set(id, { name: c.name, data }); status('Zapisuję…'); clearTimeout(pushTimer); pushTimer = setTimeout(push, 900); }
async function push() {
  clearTimeout(pushTimer); if (pushing || !waiting.size) return;
  pushing = true; const [id, w] = waiting.entries().next().value, c = cvs.find(c => c.id === id);
  if (!c) waiting.delete(id);
  else {
    const r = await api('PUT', '/api/cvs/' + id, { name: w.name, data: w.data, rev: c.rev || 0 });
    if (r.ok) { c.rev = r.data.rev; if (waiting.get(id) === w) waiting.delete(id); retry = 0; if (!waiting.size) status('Zapisano na koncie'); }
    else if (r.error === 'conflict') await conflict(c);
    else if (r.error === 'net' || r.status >= 500) { status('Brak połączenia, ponawiam zapis', true); pushing = false; pushTimer = setTimeout(push, Math.min(30000, 2000 * 2 ** retry++)); return; }
    else { waiting.delete(id); status('Nie zapisano', true); toast({ login: 'Sesja wygasła. Pobierz kopię danych, zaloguj się ponownie i wczytaj ją.', many: `Na koncie może być najwyżej ${r.data.max} CV. Usuń któreś i spróbuj ponownie.`, long: 'To CV jest za duże. Zmniejsz zdjęcie.' }[r.error] || 'Nie udało się zapisać CV na koncie. Pobierz kopię danych, żeby jej nie stracić.'); }
  }
  pushing = false; if (waiting.size) push();
}
// To samo CV zmieniono gdzie indziej: tamta wersja zostaje, a nasza trafia do osobnego CV.
async function conflict(c) {
  const mine = waiting.get(c.id); waiting.delete(c.id);
  const r = await api('GET', '/api/cvs/' + c.id), n = { id: 'j' + Date.now().toString(36), name: ('Druga wersja: ' + c.name).slice(0, 80), rev: 0 };
  if (r.ok) c.rev = r.data.rev; else cvs = cvs.filter(x => x !== c);
  cvs.push(n); waiting.set(n.id, { name: n.name, data: mine.data }); if (cvId === c.id) cvId = n.id;
  form(); toast('To CV zmieniono też w innej karcie lub na innym urządzeniu. Twoje zmiany są teraz w osobnym CV.');
}
const readDoc = async id => { if (!acct) return readLocal(id); const w = waiting.get(id); if (w) return structuredClone(w.data); const r = await api('GET', '/api/cvs/' + id); if (r.ok) { const c = cvs.find(c => c.id === id); if (c) c.rev = r.data.rev; } return r.ok ? r.data.data : null; };
function useCv(id, d) { cvId = id; doc = d; undo = null; $('toast').hidden = true; saveIndex(); fresh(); }
function newCv(name, d) {
  if (acct ? waiting.has(cvId) : true) store();
  const id = 'j' + Date.now().toString(36), c = { id, name: name.trim().slice(0, 80) || 'Nowe CV', rev: 0 };
  if (acct) cvs.push(c); else
  try { localStorage.setItem(slot(id), JSON.stringify(d)); cvs.push(c); if (!saveIndex()) throw 0; }
  catch { cvs = cvs.filter(c => c.id !== id); localStorage.removeItem(slot(id)); toast('Brakuje miejsca w pamięci przeglądarki. Usuń któreś CV i spróbuj ponownie.'); return false; }
  useCv(id, d); soon(); return true;
}
async function openCv(id) { if (id === cvId) return; const d = await readDoc(id); if (!d && (acct || id !== 'main')) { form(); return toast('Nie udało się otworzyć tego CV.'); } if (!acct) store(); useCv(id, fill(d || SAMPLE)); form(); render(); }
async function dropCv() {
  const gone = cvs.find(c => c.id === cvId), d = doc; if (cvId === 'main') return;
  const next = cvs.find(c => c.id === 'main') || cvs.find(c => c !== gone), first = next && fill(await readDoc(next.id) || SAMPLE);
  if (acct) { waiting.delete(gone.id); const r = await api('DELETE', '/api/cvs/' + gone.id); if (!r.ok) return toast('Nie udało się usunąć CV. Spróbuj ponownie.'); }
  else localStorage.removeItem(slot(gone.id));
  cvs = cvs.filter(c => c !== gone); if (!next) cvs = [{ id: 'main', name: 'Główne CV', rev: 0 }]; useCv(next?.id || 'main', first || fill(SAMPLE)); form(); render();
  toast(`Usunięto CV: ${gone.name}.`, () => newCv(gone.name, d) && form());
}
// Przeniesienie CV zrobionych bez konta. Z przeglądarki znikają dopiero po zapisaniu na serwerze.
async function takeLocal() {
  offer = false; const { list, main } = localList(), all = [...(readLocal('main') ? [{ id: 'main', name: main }] : []), ...list]; let ok = 0;
  for (const c of all) {
    const data = fill(readLocal(c.id)), id = cvs.some(x => x.id === c.id && x.rev) ? 'j' + (Date.now() + ok).toString(36) : c.id, r = await api('PUT', '/api/cvs/' + id, { name: c.name, data, rev: 0 });
    if (!r.ok) { form(); return toast(r.error === 'many' ? `Na koncie może być najwyżej ${r.data.max} CV. Pozostałe zostały w przeglądarce.` : 'Nie udało się przenieść wszystkich CV. Pozostałe zostały w przeglądarce.'); }
    localStorage.removeItem(slot(c.id)); ok++; cvs = cvs.filter(x => x.id !== id); cvs.push({ id, name: c.name, rev: r.data.rev }); if (ok === 1) useCv(id, data);
  }
  localStorage.removeItem(INDEX); form(); render(); status('Zapisano na koncie'); toast(`Przeniesiono na konto: ${ok} CV.`);
}

// Tłumaczenie
let engNo = 0, eng = null;
async function engineInfo() {
  const no = ++engNo; eng = null; if (!$('how')) return;
  const e = await TR.engine(doc.cur, target); if (no !== engNo || !$('how')) return;
  eng = e;
  $('how').textContent = !e ? `Ta przeglądarka nie tłumaczy automatycznie. Otwórz kreator w Chrome lub Edge na komputerze${acct ? '' : ', zaloguj się'} albo skopiuj wersję i przetłumacz ją samodzielnie.`
    : e.kind === 'browser' ? 'Tłumaczy Twoja przeglądarka, więc treść CV nie opuszcza komputera. Za pierwszym razem pobierze słownik.'
    : `Kliknięcie wyśle treść CV do usługi ${e.name}. Pola z imieniem, kontaktem, miastem oraz nazwami firm i uczelni nie są wysyłane.`;
  $('translate').disabled = !e || !!busy;
}
const showBusy = () => { if (!$('prog')) return; $('prog').hidden = !busy; if (!busy) return; $('translate').disabled = true; $('progtext').textContent = busy.text + '…'; if (busy.part === null) $('bar').removeAttribute('value'); else $('bar').value = busy.part; };
function putVersion(to, c, msg) {
  const prev = doc.vers[to], from = doc.cur;
  doc.vers[to] = c; doc.cur = to; form(); soon();
  toast(msg, () => { if (prev) doc.vers[to] = prev; else delete doc.vers[to]; doc.cur = doc.vers[from] ? from : Object.keys(doc.vers)[0]; form(); soon(); });
}
async function translate() {
  if (busy || !eng) return;
  const from = doc.cur, to = target, src = doc.vers[from], mine = doc;
  busy = { text: 'Przygotowanie', part: null }; showBusy();
  try {
    const c = await TR.content(src, from, to, eng, (text, part) => { busy = { text, part }; showBusy(); });
    busy = null;
    if (doc !== mine || doc.vers[from] !== src) { form(); return; }
    putVersion(to, c, `Gotowe: ${langName(to).toLowerCase()}. Przeczytaj całość, zanim wyślesz CV.`);
  } catch (e) { busy = null; form(); toast(/^(Limit|CV|Tłum)/.test(e.message) ? e.message : 'Tłumaczenie się nie udało. Spróbuj ponownie.'); }
}

const store = () => { if (acct) return queue(cvId, structuredClone(doc)); try { localStorage.setItem(slot(cvId), JSON.stringify(doc)); full = false; status('Zapisano w tej przeglądarce'); } catch { if (!full) toast('Przeglądarka nie zapisała zmian. Pobierz kopię danych, żeby ich nie stracić.'); full = true; status('Nie zapisano', true); } };

// Cofnij i ponów: migawki całego dokumentu. Zdjęcie jest współdzielone, więc historia nie zajmuje dużo pamięci.
let past = [], future = [], base = null, histTimer;
const snap = () => ({ ...structuredClone({ ...doc, photo: null }), photo: doc.photo && { ...doc.photo } });
const same = (a, b) => JSON.stringify({ ...a, photo: null }) === JSON.stringify({ ...b, photo: null }) && ['src', 'x', 'y', 'z', 'shape', 'on'].every(k => a.photo?.[k] === b.photo?.[k]);
const tools = () => { $('undo').disabled = !past.length; $('redo').disabled = !future.length; };
function fresh() { clearTimeout(histTimer); past = []; future = []; base = snap(); tools(); }
function commit() { clearTimeout(histTimer); if (!base || same(base, doc)) return; past.push(base); if (past.length > 80) past.shift(); future = []; base = snap(); tools(); }
function travel(from, to) {
  commit(); const d = from.pop(); if (!d) return;
  const id = document.activeElement?.id; to.push(base); doc = d; base = snap(); $('toast').hidden = true; form(); store(); render();
  const el = id && $(id); if (el && $('panel').contains(el)) { el.focus({ preventScroll: true }); if (el.setSelectionRange && /text/.test(el.type)) el.setSelectionRange(el.value.length, el.value.length); }
}

const pages = n => `${n} ${many(n, 'strona', 'strony', 'stron')}`;
let zoom = 'page', scale = 1;
// Podgląd: 100% to prawdziwa szerokość A4 (794 px). Tekst łamie się tak samo przy każdym powiększeniu.
function size() {
  const p = $('scroll'), wide = (p.clientWidth - (innerWidth < 900 ? 32 : 96)) / 794, tall = (p.clientHeight - 112) / 1123;
  scale = zoom === 'width' ? Math.min(1.5, wide) : zoom === 'page' ? Math.min(wide, Math.max(innerWidth < 900 ? 0 : .62, tall)) : zoom;
  $('sheets').style.width = Math.round(794 * scale) + 'px'; $('zoom').textContent = Math.round(scale * 100) + '%';
  for (const b of document.querySelectorAll('[data-fit]')) b.setAttribute('aria-pressed', b.dataset.fit === zoom);
}
function pageNo() {
  const all = [...$('sheets').children], box = $('scroll').getBoundingClientRect(), mid = box.top + box.height / 2; let n = 1;
  all.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) n = i + 1; });
  $('pageno').textContent = all.length > 1 ? `Strona ${n} z ${all.length}` : '1 strona';
}
let active = null;
// Edytowany fragment jest lekko podświetlony na podglądzie.
function glow(jump) {
  for (const r of $('sheets').querySelectorAll('.glow')) r.remove(); if (!active) return;
  const key = active.replace(/\.(city|to|now)$/, m => m === '.city' ? '.org' : '.from').replace(/^(phone|city|links)$/, m => $('sheets').querySelector(`[data-ref=${m}]`) ? m : 'email');
  const hit = [...$('sheets').querySelectorAll('[data-ref]')].filter(t => t.dataset.ref === key);
  for (const t of hit) { const b = t.getBBox(), r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); for (const [k, v] of Object.entries({ x: b.x - 3, y: b.y - 1, width: b.width + 6, height: b.height + 2, rx: 2, class: 'glow' })) r.setAttribute(k, v); t.before(r); }
  if (jump && hit[0]) { const r = hit[0].getBoundingClientRect(), box = $('scroll').getBoundingClientRect(); if (r.top < box.top + 20 || r.bottom > box.bottom - 70) $('scroll').scrollBy({ top: r.top - box.top - box.height * .35, behavior: 'instant' }); }
}
function render() {
  if (CV.TPL[doc.tpl].draw && !extra) moreFonts();
  cv = flat(); last = CV.layout(cv); thumbs();
  for (const el of document.querySelectorAll('[data-card]')) { const s = el.querySelector('.head .open span'), id = el.dataset.card; s.firstElementChild.textContent = navName(id); s.lastElementChild.textContent = secInfo(id); }
  for (const d of document.querySelectorAll('[data-item]')) {
    const p = d.dataset.item.split('.'), i = +p.pop(), k = p.join('.'), e = get(k)?.[i]; if (!e) continue;
    const s = d.querySelector('.head .open span'); s.firstElementChild.textContent = itemName(e, BLOCKS[k] || OWN, i); s.lastElementChild.textContent = itemInfo(e);
  }
  $('sheets').innerHTML = CV.svg(last); size(); pageNo(); glow();
  const n = last.pages.length, near = n > 1 && last.fill < n - .3;
  $('over').hidden = !near && n < 3; $('overtext').textContent = near ? `CV ma ${pages(n)}, a ostatnia nie jest pełna.` : `CV ma ${pages(n)}. Rekruterzy rzadko czytają więcej niż dwie.`; $('squeeze').hidden = n !== 2 || !near;
  notes = review(); const bad = notes.filter(x => !x.ok).length; $('badge').textContent = bad || ''; $('badge').hidden = !bad; $('checkbtn').setAttribute('aria-label', bad ? `Analiza CV, uwagi: ${bad}` : 'Analiza CV, bez uwag');
  if (tab === 'check') { showReview(); clearTimeout(auditTimer); auditTimer = setTimeout(audit, 500); }
}
let auditTimer;
const soon = () => { store(); clearTimeout(timer); timer = setTimeout(render, 90); clearTimeout(histTimer); histTimer = setTimeout(commit, 400); };
// Dobiera po kolei odstępy, marginesy i wielkość tekstu, zaczynając od najmniej widocznych.
function squeeze() {
  const was = { size: doc.size, lead: doc.lead, margin: doc.margin }, start = mm(), fits = () => CV.layout(flat()).pages.length === 1;
  if (fits()) return toast('CV już mieści się na jednej stronie.');
  for (let k = 0; k <= 10; k++) {
    doc.lead = Math.min(was.lead, +(1 - k * .015).toFixed(3)); doc.margin = Math.min(start, Math.max(10, Math.round(start - k * .9))); doc.size = String(Math.min(was.size, +(10.5 - k * .16).toFixed(2)));
    if (fits()) { form(); soon(); return toast('CV mieści się na jednej stronie.', () => { Object.assign(doc, was); form(); soon(); }); }
  }
  Object.assign(doc, was); render(); toast('Tekstu jest za dużo na jedną stronę, nawet po zmniejszeniu. Skróć opisy najstarszych stanowisk.');
}

function toast(msg, back) {
  clearTimeout(toastTimer); undo = back;
  $('toast').firstElementChild.textContent = msg; $('toast').lastElementChild.hidden = !back; $('toast').hidden = false;
  toastTimer = setTimeout(() => $('toast').hidden = true, back ? 9000 : 6000);
}

// Odczyt gotowego PDF
let pdfjsReady, auditNo = 0;
const loadPdfjs = () => pdfjsReady ??= import('./vendor/pdf.min.mjs').then(lib => {
  lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.mjs'; return lib;
}).catch(e => { pdfjsReady = null; throw e; });
async function read(buffer) {
  const lib = await loadPdfjs(), task = lib.getDocument({ data: new Uint8Array(buffer) }), doc = await task.promise;
  let out = '';
  for (let i = 1; i <= doc.numPages; i++) for (const it of (await (await doc.getPage(i)).getTextContent()).items) out += it.str + (it.hasEOL ? '\n' : '');
  await task.destroy();
  return out;
}
async function audit() {
  const no = ++auditNo, bare = s => s.replace(/\s+/g, ''); let got, p;
  try { p = CV.pdf(cv); got = await read(p.buffer); } catch { if (no === auditNo && $('raw')) $('pdfok').textContent = 'Nie udało się wczytać czytnika PDF. Odśwież stronę i spróbuj ponownie.'; return; }
  if (no !== auditNo || !$('raw')) return;
  const ok = bare(got) === bare(p.layout.plain); $('raw').textContent = got; $('pdfok').className = ok ? 'good' : 'bad';
  $('pdfok').textContent = ok ? 'Cały tekst odczytany bez zmian i we właściwej kolejności.' : 'Tekst z PDF różni się od wpisanego. Sprawdź go poniżej.';
}
// Stałe reguły, bez AI. Każda uwaga prowadzi do pola, które trzeba poprawić.
let notes = [];
function review() {
  const out = [], add = (ok, good, bad, sec, ref) => out.push({ ok: !!ok, text: ok ? good : bad, sec, ref }), on = id => CV.shown(cv, id);
  const okDate = s => !s?.trim() || /^(0[1-9]|1[0-2])\.(19|20)\d\d$|^(19|20)\d\d$/.test(s.trim()), rows = ref => last.pages.flatMap(p => p.ops).filter(o => o.ref === ref && o.s !== '•').length;
  add(cv.name.trim(), 'Imię i nazwisko są w CV.', 'Wpisz imię i nazwisko.', 'who', 'name');
  add(/^[^\s@|]+@[^\s@|]+\.[a-z]{2,}$/i.test(cv.email.trim()), 'Adres e-mail wygląda poprawnie.', 'Podaj poprawny adres e-mail.', 'who', 'email');
  add(cv.phone.replace(/\D/g, '').length > 8, 'Numer telefonu jest pełny.', 'Podaj pełny numer telefonu.', 'who', 'phone');
  if (!cv.city.trim()) add(0, '', 'Dodaj miasto. Rekruterzy często filtrują po lokalizacji.', 'who', 'city');
  if (!cv.links.trim()) add(0, '', 'Dodaj link do LinkedIn lub portfolio, jeśli je masz.', 'who', 'links');
  add(on('exp') && on('edu') && on('skills'), 'Są doświadczenie, wykształcenie i umiejętności.', `Uzupełnij sekcję: ${navName(['exp', 'edu', 'skills'].find(id => !on(id)) || 'exp')}.`, ['exp', 'edu', 'skills'].find(id => !on(id)));
  const long = rows('summary'); if (on('summary')) add(long <= 5, 'Podsumowanie jest zwięzłe.', `Podsumowanie ma ${long} ${many(long, 'linię', 'linie', 'linii')}. Skróć je do czterech lub pięciu.`, 'summary', 'summary'); else add(0, '', 'Dodaj podsumowanie: 2–4 zdania o Tobie.', 'summary', 'summary');
  if (on('exp')) {
    const jobs = cv.exp.map((e, i) => [e, `exp.${i}`]).filter(([e]) => e.title || e.org), num = d => /\d+\s?(%|proc|zł|pln|eur|€|\$|tys|mln|osób|k\b)|\b\d+\b/i.test(d || '');
    const empty = jobs.find(([e]) => !CV.lines(e.desc).length), dry = jobs.filter(([e]) => CV.lines(e.desc).length && !num(e.desc)), wall = jobs.find(([e]) => CV.lines(e.desc).some(l => l.length > 230));
    if (empty) add(0, '', `Opisz zadania i wyniki: ${itemName(empty[0], BLOCKS.exp, 0)}.`, 'exp', empty[1] + '.desc');
    if (dry.length) add(0, '', `Dodaj liczbę albo wynik: ${itemName(dry[0][0], BLOCKS.exp, 0)}.`, 'exp', dry[0][1] + '.desc'); else if (!empty) add(1, 'Opisy stanowisk zawierają liczby i wyniki.');
    if (wall) add(0, '', `Podziel długi punkt na krótsze: ${itemName(wall[0], BLOCKS.exp, 0)}.`, 'exp', wall[1] + '.desc');
  }
  const dated = ['exp', 'edu'].filter(on).flatMap(k => cv[k].map((e, i) => [e, k, i])).filter(([e]) => e.title || e.org), wrong = dated.find(([e]) => !e.from?.trim() || !e.now && !e.to?.trim() || !okDate(e.from) || !e.now && !okDate(e.to));
  if (dated.length) add(!wrong, 'Daty są pełne i w jednym formacie.', wrong && `Uzupełnij daty w formacie MM.RRRR: ${itemName(wrong[0], BLOCKS[wrong[1]], wrong[2])}.`, wrong?.[1], wrong && `${wrong[1]}.${wrong[2]}.${!wrong[0].from?.trim() || !okDate(wrong[0].from) ? 'from' : 'to'}`);
  const core = ['exp', 'edu', 'skills'], standard = new Set(Object.values(CV.HEADS).flatMap(h => core.map(id => h[id].toLowerCase()))), odd = core.find(id => on(id) && !standard.has(CV.title(cv, id).toLowerCase()));
  if (odd) add(0, '', `ATS może nie rozpoznać tytułu „${CV.title(cv, odd)}”. Standardowy jest bezpieczniejszy.`, odd, 'titles.' + odd);
  const bare = cv.custom.findIndex(c => !c.title.trim() && on(c.id)); if (bare >= 0) add(0, '', 'Nadaj tytuł własnej sekcji.', cv.custom[bare].id, `custom.${bare}.title`);
  add(CV.TPL[cv.tpl].ats, 'Szablon ma jedną kolumnę, którą ATS czyta po kolei.', 'Szablon ma dwie kolumny. Na portale rekrutacyjne wybierz szablon pod ATS.', 'look');
  add(last.pages.length < 3, `Długość: ${pages(last.pages.length)}.`, `CV ma ${pages(last.pages.length)}. Skróć je do dwóch.`, 'look');
  if (last.missing.length) add(0, '', 'Tych znaków nie da się zapisać w PDF: ' + last.missing.slice(0, 12).join(' '));
  return out;
}
function showReview() {
  if (!$('review')) return; const bad = notes.filter(x => !x.ok), good = notes.filter(x => x.ok);
  $('review').innerHTML = `${bad.length ? `<h3>Do poprawy <span>${bad.length}</span></h3><ul class="notes">${bad.map(x => `<li><span>${esc(x.text)}</span>${x.sec ? `<button type="button" data-do="fix" data-k="${x.sec}" data-ref="${x.ref || ''}">Popraw</button>` : ''}</li>`).join('')}</ul>` : '<p class="good">Nie mam uwag. Przeczytaj jeszcze całość na głos przed wysłaniem.</p>'}
    <h3>W porządku <span>${good.length}</span></h3><ul class="notes ok">${good.map(x => `<li>${esc(x.text)}</li>`).join('')}</ul>`;
}

async function save(filename, data, type) {
  const blob = new Blob([data], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function view(v) { document.body.dataset.view = v; for (const b of document.querySelectorAll('[data-go]')) b.setAttribute('aria-pressed', v === 'page'); if (v === 'page') { size(); pageNo(); } }
const getPdf = async () => { await moreFonts(); return save(CV.fileName(flat()) + (Object.keys(doc.vers).length > 1 ? '_' + doc.cur.toUpperCase() : '') + '.pdf', CV.pdf(flat()).buffer, 'application/pdf'); };

async function start() {
  const oops = t => { $('overtext').textContent = t; $('squeeze').hidden = true; $('over').hidden = false; };
  const me = await api('GET', '/api/auth/me'), q = new URLSearchParams(location.search), want = q.get('cv');
  if (me.ok && me.data.user) {
    acct = me.data.user.email;
    const l = await api('GET', '/api/cvs'); if (!l.ok) return oops('Nie udało się wczytać CV z konta. Odśwież stronę.');
    if (l.data.cvs.length) { cvs = l.data.cvs.map(({ id, name, rev }) => ({ id, name, rev })).sort((a, b) => (b.id === 'main') - (a.id === 'main')); cvId = cvs.some(c => c.id === want) ? want : l.data.cvs[0].id; } else cvs[0].rev = 0;
    const d = l.data.cvs.length ? await readDoc(cvId) : SAMPLE; if (!d) return oops('Nie udało się otworzyć CV z konta. Odśwież stronę.');
    doc = fill(d); offer = !!(readLocal('main') || localList().list.length);
    $('me').textContent = 'Moje konto'; status(l.data.cvs.length ? 'Zapisano na koncie' : '');
  } else {
    const { cur, list, main } = localList(); cvs[0].name = main; cvs.push(...list); if (cvs.some(c => c.id === cur)) cvId = cur;
    const mine = readLocal(cvId); doc = fill(mine || SAMPLE); status(mine ? 'Zapisano w tej przeglądarce' : '');
  }
  fresh();
  const tpl = q.get('szablon'), tone = '#' + q.get('kolor'); if (tpl && Object.hasOwn(CV.TPL, tpl)) { pick(tpl); if (COLORS.some(c => c[0] === tone)) doc.color = tone; commit(); }
  if (location.hash === '#oferta') tab = 'offer';
  document.body.classList.remove('wait'); $('save').disabled = false; view('edit'); form(); render(); moreFonts();
  if (location.hash === '#wgraj') askFile();
}
addEventListener('beforeunload', e => { if (waiting.size) { push(); e.preventDefault(); } });
addEventListener('visibilitychange', () => { if (document.hidden) push(); });
addEventListener('resize', () => { if (last) { size(); pageNo(); } });

const panel = $('panel');
panel.addEventListener('input', e => {
  const t = e.target, v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.id === 'target') { target = v; engineInfo(); return; }
  if (t.id === 'posting') { doc.job.ad = v; return soon(); }
  if (t.id === 'photo-on') { doc.photo.on = v; return soon(); }
  if (t.id === 'ink') { doc.color = v; for (const b of $('colors').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === v); return soon(); }
  if (t.dataset.photo) { doc.photo[t.dataset.photo] = +v; return crop(); }
  if (t.dataset.look) { const k = t.dataset.look; doc[k] = k === 'size' ? (v * .105).toFixed(2) : k === 'lead' ? v / 100 : +v; t.previousElementSibling.textContent = v + (k === 'margin' ? ' mm' : '%'); return soon(); }
  const p = t.dataset.p?.split('.'); if (!p) return;
  const key = p.pop(); p.reduce((o, k) => o[k], doc.vers[doc.cur])[key] = v;
  if (key === 'rodo') $('klauzula').hidden = !v;
  if (key === 'now') $(p.join('-') + '-to').disabled = v;
  soon();
});
// Daty wpisane jako 032022, 3/2022 albo 2022-03 zamieniamy na 03.2022.
panel.addEventListener('change', e => {
  const t = e.target; if (!('date' in t.dataset)) return;
  const s = t.value.trim(), a = s.match(/^(\d{1,2})\s*[./\- ]?\s*((?:19|20)\d\d)$/), b = s.match(/^((?:19|20)\d\d)\s*[./\-]\s*(\d{1,2})$/), [m, y] = a ? [a[1], a[2]] : b ? [b[2], b[1]] : [];
  if (+m >= 1 && +m <= 12) { t.value = m.padStart(2, '0') + '.' + y; t.dispatchEvent(new Event('input', { bubbles: true })); }
});
panel.addEventListener('focusin', e => { const p = e.target.dataset.p; if (p && p !== active) { active = p; glow(true); } });
panel.addEventListener('focusout', () => setTimeout(() => { if (!panel.contains(document.activeElement) && document.hasFocus()) { active = null; glow(); } }));
panel.addEventListener('dragover', e => { if (e.target.closest('#drop')) e.preventDefault(); });
panel.addEventListener('drop', e => { if (e.target.closest('#drop')) { e.preventDefault(); addPhoto(e.dataTransfer.files[0]); } });
panel.addEventListener('pointerdown', e => {
  if (e.target.id !== 'face' || !pic && !doc.photo) return;
  const f = e.target, p = doc.photo; let { clientX: x, clientY: y } = e; f.setPointerCapture(e.pointerId);
  f.onpointermove = m => {
    if (!pic || pic.src !== p.src) return crop();
    const { width: w, height: h } = pic.img, s = Math.min(w, h) / p.z, k = s / f.clientWidth, mv = (v, d, room) => room > 1 ? Math.min(1, Math.max(0, v - d * k / room)) : v;
    p.x = mv(p.x, m.clientX - x, w - s); p.y = mv(p.y, m.clientY - y, h - s); x = m.clientX; y = m.clientY;
    for (const a of ['x', 'y']) panel.querySelector(`[data-photo=${a}]`).value = p[a];
    crop();
  };
  f.onpointerup = f.onpointercancel = () => f.onpointermove = null;
});
$('photo').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; addPhoto(f); });

// Zmiana kolejności: przeciąganie za uchwyt albo strzałki na klawiaturze.
function move(k, i, j) {
  if (i === j) return;
  if (k === 'secs') { const o = CV.order(cv); o.splice(j, 0, ...o.splice(i, 1)); doc.order = o; }
  else { const l = get(k), was = l.map((_, n) => opened.has(`${k}.${n}`)); l.splice(j, 0, ...l.splice(i, 1)); was.splice(j, 0, ...was.splice(i, 1)); for (const o of [...opened]) if (o.startsWith(k + '.')) opened.delete(o); was.forEach((v, n) => v && opened.add(`${k}.${n}`)); }
  form(); soon();
}
const gripAt = (k, i) => panel.querySelector(`[data-grip="${k}"][data-i="${i}"]`);
panel.addEventListener('keydown', e => {
  const g = e.target.closest('[data-grip]'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!g || !d) return; e.preventDefault();
  const k = g.dataset.grip, i = +g.dataset.i, n = panel.querySelectorAll(`[data-grip="${k}"]`).length, j = i + d; if (j < 0 || j >= n) return;
  move(k, i, j); gripAt(k, j).focus(); $('live').textContent = `Pozycja ${j + 1} z ${n}`;
});
panel.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-grip]'); if (!g || e.button) return; e.preventDefault(); g.focus({ preventScroll: true });
  const k = g.dataset.grip, from = +g.dataset.i, el = g.closest(k === 'secs' ? '.card' : '.item'), list = [...el.parentElement.children], gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
  const top0 = panel.scrollTop, spots = list.map(x => ({ top: x.offsetTop, h: x.offsetHeight })), step = spots[from].h + gap; let to = from, y = e.clientY, raf;
  const place = () => {
    const box = panel.getBoundingClientRect(); if (y < box.top + 50) panel.scrollTop -= 9; else if (y > box.bottom - 50) panel.scrollTop += 9;
    const dy = y - e.clientY + panel.scrollTop - top0, a = spots[from].top + dy, b = a + spots[from].h;
    to = from; spots.forEach((s, i) => { const mid = s.top + s.h / 2; if (i < from && a < mid) to = Math.min(to, i); if (i > from && b > mid) to = Math.max(to, i); });
    el.style.transform = `translateY(${dy}px)`; list.forEach((x, i) => { if (x !== el) x.style.transform = i > from && i <= to ? `translateY(${-step}px)` : i < from && i >= to ? `translateY(${step}px)` : ''; });
    raf = requestAnimationFrame(place);
  };
  const end = ev => { cancelAnimationFrame(raf); removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); removeEventListener('keydown', esc1, true); panel.classList.remove('sorting'); el.classList.remove('drag'); for (const x of list) x.style.transform = ''; if (ev?.type === 'pointerup' && to !== from) { move(k, from, to); gripAt(k, to)?.focus({ preventScroll: true }); } };
  const go = m => { y = m.clientY; }, esc1 = m => { if (m.key === 'Escape') end(); };
  panel.classList.add('sorting'); el.classList.add('drag'); addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('keydown', esc1, true); place();
});

// Kliknięcie w podgląd otwiera pole, z którego pochodzi najbliższy tekst.
$('sheets').addEventListener('click', e => {
  const page = e.target.closest('svg'); if (!page) return;
  let best, far = 1e9;
  for (const t of page.querySelectorAll('[data-sec]')) { const r = t.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = Math.hypot(dx, dy); if (d < far) { far = d; best = t; } }
  if (best) reveal(best.dataset.sec, best.dataset.ref);
});
$('scroll').addEventListener('scroll', pageNo, { passive: true });
$('scroll').addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(scale * (e.deltaY < 0 ? 1.08 : .92)); }, { passive: false });
const setZoom = z => { zoom = Math.min(1.5, Math.max(.4, z)); size(); pageNo(); };
$('zoomin').addEventListener('click', () => setZoom(Math.floor(scale * 10 + 1.01) / 10)); $('zoomout').addEventListener('click', () => setZoom(Math.ceil(scale * 10 - 1.01) / 10));
for (const b of document.querySelectorAll('[data-fit]')) b.addEventListener('click', () => { zoom = b.dataset.fit; size(); pageNo(); });

panel.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b) return;
  const { do: act, k } = b.dataset, i = +b.dataset.i;
  if (act === 'sec') { const el = b.closest('.card'); return fold(el, !secs.has(k), secs, k); }
  if (act === 'item') return fold(b.closest('.item'), !opened.has(k), opened, k);
  if (act === 'fix') return k === 'look' ? openTab('look') : reveal(k, b.dataset.ref);
  if (act === 'squeeze') return squeeze();
  if (act === 'match') return checkMatch();
  if (act === 'stop') { if (run) { run.stop = true; if (run.id) api('DELETE', '/api/match/' + run.id); } return; }
  if (act === 'take') return takeLocal();
  if (act === 'leave') { offer = false; return form(); }
  if (act === 'dupe') return dupe();
  if (act === 'photo') return $('photo').click();
  if (act === 'clear') return clear();
  if (act === 'take') return askFile();
  if (act === 'translate') return translate();
  if (act === 'copytext') { navigator.clipboard.writeText($('raw').textContent).then(() => toast('Skopiowano tekst.'), () => toast('Zaznacz tekst i skopiuj go ręcznie.')); return; }
  if (act === 'copy') { const c = structuredClone(doc.vers[doc.cur]); if (c.rodoText.trim() === CV.HEADS[doc.cur].rodo) c.rodoText = CV.HEADS[target].rodo; return putVersion(target, c, `Skopiowano treść do wersji: ${langName(target).toLowerCase()}.`); }

  const before = structuredClone(doc), back = () => { doc = before; form(); soon(); }; let focus = `[data-do="${act}"][data-k="${k}"]`;
  if (act === 'tpl') pick(k);
  if (act === 'color') doc.color = k;
  if (act === 'font') doc.font = k || null;
  if (act === 'relook') Object.assign(doc, { size: LOOK.size, lead: 1, margin: null, font: null, order: null, ...(CV.TPL[doc.tpl].draw && { color: CV.TPL[doc.tpl].ink }) });
  if (act === 'hide') doc.hidden = doc.hidden.includes(k) ? doc.hidden.filter(x => x !== k) : [...doc.hidden, k];
  if (act === 'shape') doc.photo.shape = k;
  if (act === 'unphoto') { doc.photo = null; toast('Usunięto zdjęcie.', back); focus = '[data-do=photo]'; }
  if (act === 'lang') doc.cur = k;
  if (act === 'dellang') { delete doc.vers[k]; if (doc.cur === k) doc.cur = Object.keys(doc.vers)[0]; toast(`Usunięto wersję: ${langName(k).toLowerCase()}.`, back); focus = '#target'; }
  if (act === 'add') { get(k).push({}); opened.add(`${k}.${get(k).length - 1}`); focus = `#${k.replace(/\./g, '-')}-${get(k).length - 1}-title`; }
  if (act === 'del') { const was = get(k).map((_, n) => opened.has(`${k}.${n}`)); was.splice(i, 1); get(k).splice(i, 1); for (const o of [...opened]) if (o.startsWith(k + '.')) opened.delete(o); was.forEach((v, n) => v && opened.add(`${k}.${n}`)); toast('Usunięto wpis.', back); focus = `[data-do=add][data-k="${k}"]`; }
  // Własne sekcje istnieją we wszystkich wersjach językowych, każda z własną treścią.
  if (act === 'own') {
    const id = 'own-' + Date.now().toString(36), at = doc.vers[doc.cur].custom.length, name = PRESET[i][0].startsWith('Inn') ? '' : PRESET[i][0];
    for (const l in doc.vers) doc.vers[l].custom.push({ id, kind: k, title: l === 'pl' ? name : '', text: '', items: k === 'entries' ? [{}] : [] });
    secs.clear(); secs.add(id); opened.add(`custom.${at}.items.0`); focus = `#custom-${at}-title`;
  }
  if (act === 's-del') { for (const l in doc.vers) doc.vers[l].custom = doc.vers[l].custom.filter(s => s.id !== k); toast('Usunięto sekcję ze wszystkich wersji językowych.', back); focus = '#newsec button'; }
  form(); soon(); commit(); panel.querySelector(focus)?.focus({ preventScroll: act !== 'own' && act !== 'add' });
});

function dupe() { const d = structuredClone(doc); if (newCv('Kopia: ' + cvs.find(c => c.id === cvId).name, d)) { form(); render(); toast('Utworzono kopię. Zmieniaj ją śmiało, poprzednie CV zostaje bez zmian.'); } }
function clear() { const before = structuredClone(doc); doc = fill({ v: 2, tpl: doc.tpl, size: doc.size, color: doc.color, font: doc.font, vers: { pl: {} } }); secs.clear(); secs.add('who'); tab = 'content'; view('edit'); form(); soon(); toast('Formularz jest pusty.', () => { doc = before; form(); soon(); }); panel.scrollTop = 0; $('name').focus({ preventScroll: true }); }

// Menu pod nazwą dokumentu.
for (const b of document.querySelectorAll('[popovertarget]')) $(b.getAttribute('popovertarget')).addEventListener('toggle', e => { b.setAttribute('aria-expanded', e.newState === 'open'); });
$('files').addEventListener('beforetoggle', e => { if (e.newState !== 'open') return; const r = $('docmenu').getBoundingClientRect(); $('files').style.left = Math.max(12, Math.min(r.right - 300, innerWidth - 312)) + 'px'; $('files').style.top = r.bottom + 8 + 'px'; });
$('files').addEventListener('click', e => {
  const b = e.target.closest('[data-file]'); if (!b) return; $('files').hidePopover(); const a = b.dataset.file;
  if (a === 'open') openCv(b.dataset.k);
  if (a === 'new') { if (newCv('Nowe CV', fill({ v: 2, tpl: doc.tpl, color: doc.color, vers: { pl: {} } }))) { secs.clear(); secs.add('who'); tab = 'content'; form(); render(); $('name').focus(); } }
  if (a === 'dupe') dupe(); if (a === 'clear') clear(); if (a === 'drop') dropCv(); if (a === 'import') $('open').click(); if (a === 'take') askFile();
  if (a === 'export') save(CV.fileName(cv) + '.json', JSON.stringify(doc, null, 1), 'application/json');
});
$('docname').addEventListener('input', e => { const c = cvs.find(c => c.id === cvId); c.name = e.target.value.trim().slice(0, 80) || 'CV bez nazwy'; acct ? store() : saveIndex(); fileMenu(); });
$('docname').addEventListener('change', e => { e.target.value = cvs.find(c => c.id === cvId).name; });
$('docname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('open').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const before = doc;
  try {
    const d = JSON.parse(await f.text()); if (!d || ![1, 2].includes(d.v)) throw 0;
    doc = fill(d); form(); soon(); toast('Wczytano kopię.', () => { doc = before; form(); soon(); });
  } catch { toast('To nie jest kopia danych z tego kreatora.'); }
});
// Gotowe CV z PDF lub Worda. Plik czyta przeglądarka, nic nie idzie na serwer.
let taken = null, takeNo = 0;
const count = (n, a, b, c) => `${n} ${many(n, a, b, c)}`;
function takeBox(html) { $('take').innerHTML = `<h2 id="takehead">Wgraj gotowe CV</h2>${html}`; if (!$('take').open) $('take').showModal(); }
function askFile(why) {
  taken = null; takeNo++;
  takeBox(`${why ? `<p class="bad" role="alert">${esc(why)}</p>` : '<p>Kreator przepisze dane z pliku do swoich pól. Potem sprawdzisz je i poprawisz.</p>'}
    <button type="button" id="spot" data-take="pick"><b>Wybierz plik PDF lub Word</b><small>albo upuść go tutaj</small></button>
    <small>Plik zostaje na Twoim komputerze. Odczytuje go przeglądarka.</small><div class="row end"><button type="button" data-take="close">Anuluj</button></div>`);
}
async function takeFile(f) {
  if (!f) return; const no = ++takeNo, kind = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? 'pdf' : /\.docx$/i.test(f.name) ? 'docx' : '';
  if (!kind) return askFile(/\.(doc|odt|rtf|pages)$/i.test(f.name) ? 'Tego formatu kreator nie czyta. Otwórz plik w swoim edytorze i zapisz go jako PDF albo .docx.' : 'Wybierz plik PDF albo .docx.');
  if (f.size > 15e6) return askFile('Ten plik ma ponad 15 MB. Zapisz go w mniejszym rozmiarze i spróbuj ponownie.');
  takeBox('<p role="status">Czytam plik…</p>');
  try {
    await import('./import.js'); const data = await f.arrayBuffer(), lines = kind === 'pdf' ? await CVIN.fromPdf(await loadPdfjs(), data) : await CVIN.fromDocx(data);
    if (no !== takeNo || !$('take').open) return; taken = { ...CVIN.parse(lines), file: f.name.replace(/\.\w+$/, '') }; showTaken();
  } catch (e) {
    if (no !== takeNo || !$('take').open) return;
    askFile(e.code === 'scan' ? 'W tym pliku nie ma tekstu, jest tylko obraz strony, na przykład skan. Kreator nie odczyta z niego danych. Systemy rekrutacyjne też mogą mieć z nim kłopot.' : e.name === 'PasswordException' ? 'Ten PDF jest chroniony hasłem. Zapisz go bez hasła i spróbuj ponownie.' : 'Nie udało się odczytać tego pliku. Zapisz CV jeszcze raz jako PDF i spróbuj ponownie.');
  }
}
function showTaken() {
  const c = taken.cv, n = s => CV.lines(s).length, rows = [], check = [], add = (a, b) => b && rows.push([a, b]);
  add('Dane', [c.name, c.role].filter(Boolean).join(', ')); add('Kontakt', [c.email, c.phone, c.city, ...CV.lines(c.links)].filter(Boolean).join(', '));
  add('Podsumowanie', c.summary && 'jest'); add('Doświadczenie', c.exp.map(e => e.title || e.org).filter(Boolean).join(', ') || c.exp.length && count(c.exp.length, 'wpis', 'wpisy', 'wpisów'));
  add('Wykształcenie', c.edu.map(e => e.org || e.title).filter(Boolean).join(', ')); add('Umiejętności', c.skills && CV.lines(c.skills).join(', ').slice(0, 140)); add('Języki', CV.lines(c.langs).join(', '));
  add('Certyfikaty', c.certs && count(n(c.certs), 'pozycja', 'pozycje', 'pozycji')); add('Projekty', c.projects.length && count(c.projects.length, 'projekt', 'projekty', 'projektów')); add('Zainteresowania', c.hobby); add('Inne sekcje', c.custom.map(s => s.title).join(', '));
  const none = [['name', 'imienia i nazwiska'], ['email', 'adresu e-mail'], ['phone', 'telefonu']].filter(([k]) => !c[k]).map(x => x[1]); if (none.length) check.push(`Nie znaleziono: ${none.join(', ')}.`);
  if (!c.exp.length && !c.edu.length) check.push('Nie znaleziono doświadczenia ani wykształcenia. Układ pliku może być zbyt nietypowy.');
  const part = [...c.exp, ...c.edu].filter(e => !e.title || !e.org || !e.to && !e.now).length; if (part) check.push(`${count(part, 'wpis ma', 'wpisy mają', 'wpisów ma')} puste pole: nazwę, firmę, szkołę albo datę.`);
  if (taken.lost.length) check.push(`${count(taken.lost.length, 'wiersz nie pasował', 'wiersze nie pasowały', 'wierszy nie pasowało')} do żadnego pola. ${taken.lost.length > 1 ? 'Są' : 'Jest'} w ukrytej sekcji „Do uporządkowania”.`);
  if (taken.skipped.length) check.push(`Pominięto: ${taken.skipped.join(', ').toLowerCase()}. W CV nie są potrzebne.`);
  takeBox(`<dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
    <div class="info"><b>Porównaj wynik z oryginałem</b><p>Automatyczny odczyt może się pomylić, zwłaszcza w firmach i datach.</p>${check.length ? `<ul>${check.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div>
    <div class="row end"><button type="button" data-take="close">Anuluj</button>${doc.sample ? '<button type="button" class="main" data-take="put">Wstaw do kreatora</button>' : '<button type="button" data-take="put">Zastąp obecne CV</button><button type="button" class="main" data-take="fresh">Utwórz nowe CV</button>'}</div>`);
  $('take').querySelector('.main').focus();
}
function putTaken(apart) {
  const { cv: c, lang, lost, file } = taken, before = doc, hidden = [], custom = [...c.custom];
  if (lost.length) { custom.push({ id: 'own-reszta', kind: 'bullets', title: 'Do uporządkowania', text: lost.join('\n'), items: [] }); hidden.push('own-reszta'); }
  const one = v => v.length ? v : [{}], d = fill({ v: 2, tpl: doc.tpl, size: doc.size, color: doc.color, font: doc.font, lead: doc.lead, margin: doc.margin, hidden, cur: lang, vers: { [lang]: { ...c, custom, exp: one(c.exp), edu: one(c.edu) } } });
  $('take').close(); secs.clear(); secs.add('who'); tab = 'content';
  if (apart) { if (!newCv(file, d)) return; form(); render(); toast('Utworzono nowe CV z danymi z pliku.'); }
  else { doc = d; form(); soon(); toast('Wstawiono dane z pliku.', () => { doc = before; form(); soon(); }); }
  view('edit'); panel.scrollTop = 0;
}
$('take').addEventListener('click', e => { const a = e.target.closest('[data-take]')?.dataset.take; if (a === 'pick') $('cvfile').click(); if (a === 'close') $('take').close(); if (a === 'put') putTaken(); if (a === 'fresh') putTaken(true); });
$('take').addEventListener('close', () => { takeNo++; if (location.hash === '#wgraj') history.replaceState(null, '', location.pathname + location.search); });
$('cvfile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; takeFile(f); });
// Plik upuszczony obok pola nie może zamknąć kreatora i otworzyć się w jego miejscu.
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); $('spot')?.classList.toggle('over', !!e.target.closest?.('#spot')); } });
addEventListener('drop', e => { if (!e.dataTransfer?.files.length || e.defaultPrevented) return; e.preventDefault(); const f = e.dataTransfer.files[0]; if (doc && (/\.(pdf|docx)$/i.test(f.name) || $('take').open)) takeFile(f); });
$('toast').lastElementChild.addEventListener('click', () => { undo?.(); $('toast').hidden = true; });
$('save').addEventListener('click', getPdf); $('squeeze').addEventListener('click', squeeze);
$('undo').addEventListener('click', () => travel(past, future)); $('redo').addEventListener('click', () => travel(future, past));
for (const b of document.querySelectorAll('[data-tab-to]')) b.addEventListener('click', () => { if (b.dataset.tabTo === 'langs' && tab === 'langs') return openTab('content'); view('edit'); openTab(b.dataset.tabTo); });
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => view(document.body.dataset.view === 'page' ? 'edit' : 'page'));
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || !doc) return; const k = e.key.toLowerCase();
  if (k === 'z' && document.activeElement !== $('docname')) { e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future); }
  if (k === 'y' && document.activeElement !== $('docname')) { e.preventDefault(); travel(future, past); }
  if (k === 'p') { e.preventDefault(); getPdf(); }
  if (k === 's') { e.preventDefault(); store(); if (acct) push(); toast('Zapisano. Zmiany zapisują się też same.'); }
});

if (!window.jspdf || !window.CV_FONTS) { $('overtext').textContent = 'Nie udało się wczytać kreatora. Odśwież stronę.'; $('squeeze').hidden = true; $('over').hidden = false; }
else {
  useFonts(Object.keys(CV_FONTS));
  start();
}
}
