// Odczyt gotowego CV z PDF lub Worda. Działa w przeglądarce, plik nigdzie nie jest wysyłany.
// Najpierw powstają linie tekstu we właściwej kolejności, potem proste reguły rozkładają je na pola kreatora.
globalThis.CVIN = (() => {
const DOT = /^\s*[•●▪■◦○‣⁃∙·✓✔➢➤►▶◆❖*\uf0b7\uf0a7\uf0d8\uf076\uf0fc]\s*|^\s*[-–—]\s+/, low = s => s.toLowerCase();
const tidy = s => s.replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\u00ad/g, '-').replace(/[\uf0b7\uf0a7\uf0d8\uf076\uf0fc\uf0a8]/g, '•').replace(/[\ue000-\uf8ff]/g, ' ').replace(/\u00a0/g, ' ').replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl');
const bare = s => { s = s.trim(); if (/^(\S ){3,}\S(\s{2,}(\S ){2,}\S)*$/.test(s)) s = s.split(/\s{2,}/).map(w => w.replace(/ /g, '')).join(' '); return low(s).replace(/[^\p{L}\s&/]/gu, ' ').replace(/\s+/g, ' ').trim(); };

// ── PDF ──────────────────────────────────────────────────────────
const MON = 'sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paź|paz|lis|gru|jan|feb|apr|may|jun|jul|aug|sep|oct|nov|dec|mär|mai|okt|dez';
const DATE = `(?:(?:0?[1-9]|1[0-2])\\s?[./-]\\s?(?:19|20)\\d\\d|(?:19|20)\\d\\d\\s?[./-]\\s?(?:0[1-9]|1[0-2])(?!\\d)|(?:0?[1-9]|[12]\\d|3[01])[./](?:0?[1-9]|1[0-2])[./](?:19|20)\\d\\d|(?:${MON})\\p{L}*\\.?,?\\s+(?:19|20)\\d\\d|(?:19|20)\\d\\d)`;
const NOW = '(?:obecnie|teraz|nadal|do dziś|do chwili obecnej|w trakcie|trwa|aktualnie|present|current|currently|now|ongoing|today|heute|aktuell|дотепер|aujourd.hui|actualidad|oggi|heden|současnost)';
const RANGE = new RegExp(`(?<![\\p{L}\\d+])[(\\[]?\\s*(?:od\\s+|from\\s+|since\\s+|seit\\s+)?(${DATE})(?:\\s*(?:r\\.?|roku))?\\s*(?:[-–—−/]+|do|to|bis|until)\\s*(${DATE}|${NOW})(?:\\s*(?:r\\.?|roku))?\\s*[)\\]]?(?![\\p{L}\\d])`, 'iu');
const OPEN = new RegExp(`(?<![\\p{L}\\d+])[(\\[]?\\s*(?:od|since|seit)\\s+(${DATE})\\s*(?:r\\.?|roku)?\\s*[)\\]]?(?![\\p{L}\\d])`, 'iu');
const ONE = new RegExp(`(?<![\\p{L}\\d+])[(\\[]?\\s*(${DATE})\\s*(?:r\\.?|roku)?\\s*[)\\]]?(?![\\p{L}\\d])`, 'iu');
// Niektóre PDF gubią myślnik między datami.
const PAIR = new RegExp(`(?<![\\p{L}\\d+])(${DATE})\\s+(${DATE}|${NOW})\\s*$`, 'iu');
const dates = (t, one) => { let m = t.match(RANGE) || t.match(PAIR); if (m) return { from: m[1], to: m[2], at: m.index, len: m[0].length }; m = t.match(OPEN); if (m) return { from: m[1], to: 'obecnie', at: m.index, len: m[0].length }; if (one && (m = t.match(ONE))) return { from: '', to: m[1], at: m.index, len: m[0].length }; return null; };
const datish = t => { const d = dates(t, true); return !!d && t.trim().length - d.len < 6; };

// Kawałki tekstu, które stoją blisko siebie w jednym wierszu, tworzą segment.
function segments(items) {
  const out = []; items.sort((a, b) => b.y - a.y || a.x - b.x);
  const rows = []; for (const i of items) { const r = rows.findLast(r => Math.abs(r.y - i.y) < Math.max(2, Math.min(r.size, i.size) * .4)); if (r) { r.list.push(i); if (i.size > r.size) { r.size = i.size; } } else rows.push({ y: i.y, size: i.size, list: [i] }); }
  for (const r of rows) {
    r.list.sort((a, b) => a.x - b.x); let s = null;
    for (const i of r.list) {
      const gap = s ? i.x - s.r : 0;
      if (s && gap < Math.max(s.size, i.size) * 1.15) { s.t += (gap > i.size * .16 && !/\s$/.test(s.t) && !/^\s/.test(i.t) ? ' ' : '') + i.t; s.r = Math.max(s.r, i.r); s.size = Math.max(s.size, i.size); s.n += i.t.length; s.b += i.bold ? i.t.length : 0; }
      else out.push(s = { t: i.t, x: i.x, r: i.r, y: r.y, size: i.size, n: i.t.length, b: i.bold ? i.t.length : 0 });
    }
  }
  return out.filter(s => s.t.trim());
}
// Pionowy odstęp, którego prawie nic nie przecina, oznacza dwie kolumny. Kolumna samych dat to nie osobna kolumna.
function gutter(segs) {
  if (segs.length < 12) return null;
  const L = Math.min(...segs.map(s => s.x)), R = Math.max(...segs.map(s => s.r)), W = R - L; let best = null;
  for (let x = L + W * .18; x < L + W * .8; x += 3) {
    const cross = segs.filter(s => s.x < x - 1 && s.r > x + 1), left = segs.filter(s => s.r <= x + 1), right = segs.filter(s => s.x >= x - 1);
    if (left.length < 5 || right.length < 5 || cross.length > segs.length * .22) continue;
    const near = Math.min(...right.map(s => s.x)) - Math.max(...left.map(s => s.r)); if (near < 7) continue;
    const thin = p => p.filter(s => datish(s.t) || s.t.trim().length < 3).length / p.length;
    const pair = (a, b) => a.filter(s => b.some(o => Math.abs(o.y - s.y) < 3)).length / a.length;
    if (thin(right) > .4 || thin(left) > .3) continue;
    // Krótkie dopiski po prawej (miasto, data) stoją zawsze obok tekstu po lewej i nie mają własnych akapitów.
    if (pair(right, left) > .85 && right.length < left.length * .6 && !right.some(s => section(s.t))) continue;
    if (pair(left, right) > .85 && left.length < right.length * .6 && left.filter(s => section(s.t)).length < 2 && !left.some(s => /@/.test(s.t))) continue;
    // W obu kolumnach muszą stać nagłówki. Inaczej to jedna kolumna z datami lub etykietami po lewej.
    const titled = p => p.some(s => section(s.t)) || p.filter(s => s.t.length < 40 && /\p{L}{4}/u.test(s.t.replace(/ /g, '')) && s.t === s.t.toUpperCase() && !/[\d@]/.test(s.t)).length > 1;
    if (!titled(left) || !titled(right)) continue;
    const score = cross.length * 4 - Math.min(near, 40) * .2 - Math.min(left.length, right.length) * .1;
    if (!best || score < best.score) best = { x, score };
  }
  return best?.x ?? null;
}
function rowsOf(segs, page) {
  const out = []; segs.sort((a, b) => b.y - a.y || a.x - b.x);
  for (const s of segs) { const l = out.at(-1); if (l && Math.abs(l.y - s.y) < 2.5 && (!section(l.t) || /:$/.test(l.t))) { l.t += '\t' + s.t.trim(); l.r = Math.max(l.r, s.r); l.n += s.n; l.b += s.b; l.size = Math.max(l.size, s.size); } else out.push({ ...s, t: s.t.trim(), page }); }
  return out;
}
async function fromPdf(lib, buffer) {
  const task = lib.getDocument({ data: new Uint8Array(buffer), fontExtraProperties: true }), pdf = await task.promise, left = [], right = []; let chars = 0, was = null;
  try {
    for (let n = 1; n <= Math.min(pdf.numPages, 12); n++) {
      const page = await pdf.getPage(n); await page.getOperatorList().catch(() => {}); const tc = await page.getTextContent(), items = [];
      const bold = new Map(), isBold = f => { if (!bold.has(f)) { let v = false; try { const o = page.commonObjs.get(f); v = !!(o?.bold || o?.black || /bold|black|heavy|semibold|demi|-bd|,b/i.test(o?.name || '')); } catch {} bold.set(f, v); } return bold.get(f); };
      for (const i of tc.items) { if (!i.str?.trim()) continue; const [a, b, , , x, y] = i.transform, size = i.height || Math.hypot(a, b); if (Math.abs(b) > Math.abs(a)) continue; const t = tidy(i.str); chars += t.trim().length; items.push({ t, x, y, r: x + i.width, size, bold: isBold(i.fontName) }); }
      const segs = segments(items).filter(s => !/^\s*(strona|page|seite|str\.)?\s*\d+\s*((z|of|von|\/)\s*\d+)?\s*$/i.test(s.t) || s.y > page.view[3] * .1 && s.y < page.view[3] * .93);
      const g = gutter(segs) ?? (was !== null && segs.some(s => s.x >= was - 1) && !segs.some(s => s.x < was - 1 && s.r > was + 1) ? was : null); was = g;
      if (g === null) { left.push(...rowsOf(segs, n)); continue; }
      left.push(...rowsOf(segs.filter(s => s.x < g - 1), n)); right.push(...rowsOf(segs.filter(s => s.x >= g - 1), n));
    }
  } finally { await task.destroy(); }
  if (chars < 40) throw Object.assign(new Error('scan'), { code: 'scan' });
  if (right.length) right[0].col = true;
  // Stopka lub nagłówek powtórzone na każdej stronie nie należą do treści.
  const seen = new Map(), key = l => l.t.replace(/\d+/g, '#') + '|' + Math.round(l.y / 4); for (const l of [...left, ...right]) seen.set(key(l), (seen.get(key(l)) || new Set()).add(l.page));
  const keep = p => { const out = p.filter(l => l.page === 1 && l.y > 90 || seen.get(key(l)).size < 2), edge = new Map(); for (const l of out) edge.set(l.page, Math.max(edge.get(l.page) || 0, l.r)); for (const l of out) l.edge = edge.get(l.page); return out; };
  return finish([...keep(left), ...keep(right)]);
}
function finish(lines) {
  let p = null; for (const l of lines) { l.bold = l.n ? l.b / l.n > .6 : !!l.bold; l.gap = p && !l.col && p.page === l.page ? (p.y - l.y) / Math.max(l.size, 1) : 0; if (DOT.test(l.t)) { l.dot = true; l.t = l.t.replace(DOT, ''); } l.t = l.t.replace(/ {2,}/g, m => /^(\S ){3,}/.test(l.t) ? m : ' ').trim(); p = l; }
  // Znak punktu bywa osobnym wierszem albo osobnym segmentem.
  const out = []; let dot = false; for (const l of lines) { if (!l.t) { dot = dot || l.dot; continue; } l.t = l.t.replace(/^\t/, ''); if (dot) { l.dot = true; dot = false; } out.push(l); }
  return out;
}

// ── Word ─────────────────────────────────────────────────────────
async function unzip(buffer, name) {
  const v = new DataView(buffer), b = new Uint8Array(buffer); let e = buffer.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  for (let i = 0, p = v.getUint32(e + 16, true); i < v.getUint16(e + 10, true); i++) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    if (new TextDecoder().decode(b.subarray(p + 46, p + 46 + n)) === name) {
      const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.subarray(from, from + size);
      return how ? new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw);
    }
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return null;
}
async function fromDocx(buffer) {
  const src = await unzip(buffer, 'word/document.xml'); if (!src) throw new Error('docx');
  const xml = new DOMParser().parseFromString(src, 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', out = []; let y = 0;
  for (const f of [...xml.getElementsByTagName('mc:Fallback')]) f.remove();
  const kids = (el, n) => [...el.children].filter(c => c.localName === n && c.namespaceURI === W), val = el => el?.getAttributeNS(W, 'val'), off = el => el && ['0', 'false', 'none'].includes(val(el));
  function para(p) {
    const boxes = [], pr = kids(p, 'pPr')[0], style = val(pr && kids(pr, 'pStyle')[0]) || ''; let t = '', n = 0, b = 0, size = 0;
    (function walk(el) { for (const c of el.children) {
      if (c.localName === 'txbxContent') { boxes.push(c); continue; }
      if (['pPr', 'del', 'instrText'].includes(c.localName)) continue;
      if (c.localName === 'r') { const rp = kids(c, 'rPr')[0], before = t.length; walk(c); const len = t.slice(before).trim().length, bold = rp && kids(rp, 'b')[0]; n += len; if (bold && !off(bold)) b += len; size = Math.max(size, len ? (+val(rp && kids(rp, 'sz')[0]) || 22) / 2 : 0); continue; }
      if (c.localName === 't' && c.namespaceURI === W) t += c.textContent; else if (c.localName === 'tab') t += '\t'; else if (c.localName === 'br' || c.localName === 'cr') t += '\n'; else walk(c);
    } })(p);
    const head = /head|nag|title|tytu|berschrift/i.test(style), dot = !!(pr && kids(pr, 'numPr')[0]) || /list/i.test(style);
    const lines = t.split('\n').filter(s => s.trim()).map((s, i) => ({ t: tidy(s).replace(/\t+/g, '\t').trim(), x: 0, r: 0, y: --y, size: size + (head ? 2 : 0), n, b: head ? n : b, page: 1, dot: dot && !i, para: true }));
    if (!t.trim()) y -= 1; return [...lines, ...boxes.flatMap(body)];
  }
  function body(el) {
    return [...el.children].flatMap(c => {
      if (c.localName === 'p') return para(c); if (c.localName === 'sdt') return kids(c, 'sdtContent').flatMap(body); if (c.localName !== 'tbl') return [];
      const rows = kids(c, 'tr').map(r => kids(r, 'tc').map(body));
      // Tabela „data | opis” czytana jest wierszami, a układ z dwiema kolumnami tekstu kolumnami.
      if (rows.length < 4 && rows.some(r => r.length > 1 && r.filter(x => x.length > 5).length > 1)) { const w = Math.max(...rows.map(r => r.length)); return Array.from({ length: w }, (_, i) => rows.flatMap(r => r[i] || [])).flat(); }
      return rows.flatMap(r => { const [a, ...more] = r.filter(x => x.length); return a?.length === 1 && more.length && !section(a[0].t) ? [{ ...a[0], t: [a[0].t, more[0][0].t].join('\t'), dot: false, b: Math.max(a[0].b, more[0][0].b) }, ...more[0].slice(1), ...more.slice(1).flat()] : [a || [], ...more].flat(); });
    });
  }
  out.push(...body(xml.getElementsByTagNameNS(W, 'body')[0])); out.forEach((l, i) => { l.y = -i; });
  if (out.reduce((a, l) => a + l.t.length, 0) < 40) throw Object.assign(new Error('scan'), { code: 'scan' });
  return finish(out);
}

// ── Sekcje ───────────────────────────────────────────────────────
const NAMES = {
  summary: 'podsumowanie|podsumowanie zawodowe|profil|profil zawodowy|profil osobisty|o mnie|o sobie|cel zawodowy|kilka słów o mnie|summary|professional summary|career summary|executive summary|profile|professional profile|personal profile|personal statement|about|about me|objective|career objective|berufsprofil|kurzprofil|über mich|profil professionnel|perfil profesional|profilo professionale|professioneel profiel|профіль|професійний профіль|profesní profil',
  exp: 'doświadczenie|doświadczenie zawodowe|doświadczenie i praktyki|przebieg kariery|przebieg kariery zawodowej|przebieg pracy zawodowej|historia zatrudnienia|zatrudnienie|kariera|kariera zawodowa|praca|praktyki|staże|praktyki i staże|staże i praktyki|praktyki zawodowe|experience|work experience|professional experience|employment|employment history|work history|career history|relevant experience|internships|berufserfahrung|berufliche erfahrung|werdegang|beruflicher werdegang|praktika|expérience|expérience professionnelle|experiencia|experiencia laboral|esperienza lavorativa|werkervaring|досвід роботи|pracovní zkušenosti',
  edu: 'wykształcenie|edukacja|wykształcenie i szkolenia|edukacja i szkolenia|przebieg edukacji|nauka|studia|education|education and training|academic background|academic history|qualifications and education|ausbildung|bildung|bildungsweg|schulbildung|studium|formation|formación académica|formación|istruzione|istruzione e formazione|opleiding|освіта|vzdělání',
  skills: 'umiejętności|kluczowe umiejętności|umiejętności i kompetencje|kompetencje|kluczowe kompetencje|umiejętności zawodowe|umiejętności techniczne|umiejętności miękkie|umiejętności twarde|umiejętności cyfrowe|umiejętności komputerowe|znajomość programów|obsługa komputera|technologie|narzędzia|programy|mocne strony|skills|key skills|core skills|technical skills|technical strengths|soft skills|hard skills|digital skills|core competencies|competencies|technologies|tools|programming skills|languages and technologies|skills and tools|expertise|strengths|kenntnisse|fähigkeiten|edv kenntnisse|it kenntnisse|compétences|habilidades|competencias|competenze|vaardigheden|навички|dovednosti',
  langs: 'języki|języki obce|znajomość języków|znajomość języków obcych|umiejętności językowe|kompetencje językowe|languages|language skills|foreign languages|sprachen|sprachkenntnisse|langues|idiomas|lingue|talen|мови|іноземні мови|jazyky',
  certs: 'certyfikaty|certyfikaty i szkolenia|szkolenia|szkolenia i certyfikaty|kursy|kursy i szkolenia|szkolenia i kursy|kursy i certyfikaty|certyfikaty i kursy|uprawnienia|uprawnienia i certyfikaty|kwalifikacje|dodatkowe kwalifikacje|certifications|certificates|licenses and certifications|licenses & certifications|courses|training|trainings|courses and certificates|certifications and training|zertifikate|weiterbildung|weiterbildungen|zertifikate und weiterbildungen|certificaciones|certificazioni|certificaten|сертифікати|сертифікати та курси|certifikáty',
  projects: 'projekty|wybrane projekty|projekty własne|portfolio|projects|personal projects|selected projects|side projects|key projects|academic projects|projekte|projets|proyectos|progetti|projecten|проєкти',
  hobby: 'zainteresowania|hobby|hobby i zainteresowania|zainteresowania i hobby|pasje|czas wolny|interests|hobbies|hobbies and interests|interests and hobbies|interessen|centres d intérêt|intereses|interessi|interesses|інтереси|zájmy',
  who: 'kontakt|dane kontaktowe|dane osobowe|dane personalne|informacje osobiste|informacje kontaktowe|contact|contact details|contact information|contact me|personal information|personal details|personal data|details|persönliche daten|kontaktdaten|coordonnées|contacto|contatti|контакти',
  rodo: 'klauzula|klauzula rodo|zgoda|zgoda rodo|rodo|klauzula informacyjna'
};
const DICT = new Map(Object.entries(NAMES).flatMap(([k, v]) => v.split('|').map(n => [n, k])));
const TIGHT = new Map([...DICT].map(([n, k]) => [n.replace(/[\s&]/g, ''), k]));
function section(t) { if (t.length > 60 || /[@\d]/.test(t)) return null; const b = bare(t.replace(/\t/g, '  ')); return DICT.get(b) || (/^(\S ){3,}/.test(t.trim()) || b.length > 7) && TIGHT.get(b.replace(/[\s&]/g, '')) || DICT.get(b.replace(/ & | \/ /g, ' i ')) || DICT.get(b.replace(/ & /g, ' and ')) || null; }
const RODO = /wyrażam zgodę|zgodnie z art\. ?6|przetwarzanie (moich )?danych osobowych|consent to the processing|processing of my personal data|verarbeitung meiner personenbezogenen/i;

// ── Kontakt ──────────────────────────────────────────────────────
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/, TEL = /(?:\+|00)?\(?\d[\d\s().-]{7,}\d/, LINK = /(?:https?:\/\/|www\.)[^\s|,;]+|(?:[\w-]+\.)*(?:linkedin|github|gitlab|behance|dribbble|medium|facebook|instagram|stackoverflow)\.(?:com|net|org)[^\s|,;]*|(?<![\w@.])[a-z][\w-]*\.(?:pl|com|dev|io|me|net|eu|org|uk|de)(?:\/[^\s|,;]*)?(?![\w@])/i;
const LABELS = 'e-?mail|adres e-?mail|mail|tel|telefon|numer telefonu|nr tel|phone|phone number|mobile|kom|komórka|adres|adres zamieszkania|address|miasto|miejscowość|lokalizacja|location|city|zamieszkanie|linkedin|github|www|strona|website|portfolio|kontakt|contact|t|e|m|a|k', LABEL = new RegExp(`^(${LABELS})\\s*[.:]\\s*`, 'i'), CELL = new RegExp(`^(${LABELS})\\s*:?\\s*\\t\\s*`, 'i');
const ZIP = /\d\d-\d{3}\s+(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+){0,2})/u, PLACE = /^\p{Lu}[\p{L}.-]+(?:[ -]\p{Lu}?[\p{L}.-]+){0,2}(?:, ?\p{Lu}[\p{L} ]+)?$/u;
const PRIVATE = /^(data urodzenia|urodzon|narodowość|obywatelstwo|stan cywilny|płeć|date of birth|birth|nationality|marital|gender|geburtsdatum|staatsangeh|pesel|wiek|age)\b/i;
function contact(line, c, spare, sure) {
  let t = line.t.replace(/:\s*\t\s*/g, ': ').replace(/\t/g, ' | '), m, hit = false;
  if ((m = t.match(/^(?:imię i nazwisko|imię, nazwisko|name|full name|name und vorname)\s*:?\s+(\p{Lu}.+)$/iu))) { c.named = m[1].trim(); return true; }
  if (PRIVATE.test(t)) { c.left.push(t.split(/[:|]/)[0].trim()); return true; }
  if (!c.email && (m = t.match(MAIL))) { c.email = m[0]; t = t.replace(m[0], ' | '); hit = true; }
  while ((m = t.match(LINK))) { const l = m[0].replace(/[).]+$/, ''); if (!c.links.includes(l)) c.links.push(l); t = t.replace(m[0], ' | '); hit = true; }
  if ((m = t.match(TEL)) && !dates(m[0], false) && m[0].replace(/\D/g, '').length >= 9 && m[0].replace(/\D/g, '').length <= 15) { c.phone ||= m[0].trim(); t = t.replace(m[0], ' | '); hit = true; }
  if (!c.city && (m = t.match(ZIP))) { c.city = m[1]; if (/\b(ul|al|os|pl)\.|\d+\s*(\/|m)\s*\d+/i.test(t)) c.left.push('Adres'); return true; }
  const rest = []; for (let p of t.split(/\s*[|•·●◦;]\s*|\s{3,}/)) {
    p = p.trim(); const lab = p.match(LABEL); if (lab) { p = p.slice(lab[0].length).trim(); hit = true; } p = p.replace(/^[^\p{L}\d+]+|[^\p{L}\d).]+$/gu, ''); if (p.length < 2 || /^(tel|e-?mail|telefon|phone|adres|linkedin|github|www)\.?$/i.test(p)) { if (p.length > 1) hit = true; continue; }
    if (PRIVATE.test(p)) { hit = true; c.left.push(p.split(':')[0].trim()); continue; }
    if (!c.city && (hit || sure || lab) && PLACE.test(p) && p.length < 40 && !dates(p, true) && !(p === c.name)) { c.city = p.replace(/, ?(polska|poland)$/i, ''); hit = true; continue; }
    rest.push(p);
  }
  if (rest.length && hit) spare.push(...rest.map(t => ({ ...line, t })));
  return hit;
}

// ── Wpisy z datami ───────────────────────────────────────────────
const ORG = /\b(sp\. ?z ?o\.? ?o|sp\. ?[kj]|s\.a\b|sa$|gmbh|ltd|inc\b|llc|corp|s\.r\.o|ag$|group|grupa|company|firma|zakład|urząd|szpital|bank|fundacja|stowarzyszenie|przedsiębiorstwo|sklep|hurtownia|restauracja|hotel|studio|agencja|centrum|biuro rachunkowe)|uniwersyte|politechnik|akademi|szkoł|liceum|technikum|zespół szkół|universit|college|school|institute|instytut|hochschule|academy|gimnazjum|wyższa/i;
const JOB = /specjalist|kierowni|menedżer|manager|develop|programist|inżynier|engineer|asystent|assistant|magazynier|kierowc|sprzedawc|kasjer|doradc|konsultant|consultant|księgow|account|analityk|analyst|grafik|design|projektant|staży|praktykant|intern\b|trainee|operator|technik\b|technician|mechanik|elektryk|spawacz|kelner|kucharz|barista|barman|recepcj|nauczyciel|lektor|teacher|lekarz|pielęgniar|ratownik|opiekun|koordynator|coordinator|dyrektor|director|prezes|\bceo\b|\bcto\b|właściciel|owner|founder|lider|leader|\blead\b|brygadzist|pracownik|worker|handlow|przedstawiciel|representative|spedytor|logisty|planist|tester|\bqa\b|administrator|architekt|architect|redaktor|copywriter|marketer|marketing|rekruter|recruiter|\bhr\b|prawnik|radca|sekretar|ochroniarz|sprząta|monter|kurier|dostawca|student researcher|researcher|scientist|officer|head of|\bvp\b|associate|specialist|support|wolontariusz|freelanc|mitarbeiter|leiter|berater|verkäufer/i;
const DEGREE = /magist|licencja|inżynier|studia|kierunek|profil|podyplomow|doktor|matur|bachelor|master|\bb\.?sc|\bm\.?sc|\bb\.?a\b|\bm\.?a\b|phd|ph\.d|degree|diploma|klasa|technik\b|zawód|abschluss|abitur|informatyk|ekonomi|zarządzanie|administracj|prawo\b|logistyk|budownictw|mechanik|psychologi|pedagogik|filologi|engineering|computer science/i;
const MONTHS = { sty: 1, lut: 2, mar: 3, kwi: 4, maj: 5, cze: 6, lip: 7, sie: 8, wrz: 9, 'paź': 10, paz: 10, lis: 11, gru: 12, jan: 1, feb: 2, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, 'mär': 3, mai: 5, okt: 10, dez: 12 };
function when(s) {
  if (!s) return ''; s = low(s.trim()); const y = s.match(/(19|20)\d\d/)?.[0]; if (!y) return ''; const w = s.match(/\p{L}{3}/u)?.[0], rest = s.replace(y, ' ').match(/\d+/g);
  const m = w ? MONTHS[w] : rest ? +rest.at(s.startsWith(y) ? 0 : -1) : 0; return m >= 1 && m <= 12 ? `${String(m).padStart(2, '0')}.${y}` : y;
}
const headish = l => (!l.dot || l.t.includes('\t')) && l.t.length < 95 && !/[.;]$/.test(l.t.replace(/(sp\. ?z ?o\. ?o|s\. ?a|inc|ltd|corp|sp\. ?[kj]|r)\.$/i, '')) && !/^\p{Ll}/u.test(l.t);
// Zawinięte wiersze wracają do jednego punktu lub akapitu.
function flow(lines) {
  const out = [], wide = Math.max(...lines.map(l => l.r), 0), left = Math.min(...lines.map(l => l.x)), full = lines.filter(l => l.r > wide - 40).length > 2, cat = /^\p{Lu}[^:.]{1,34}: \S/u, cats = cat.test(lines[0]?.t || ''); let p = null;
  for (const l of lines) {
    const t = l.t.replace(/\t/g, ' '); let more = false;
    if (p && !l.dot && !l.para && (l.gap < 1.9 || l.page !== p.page)) {
      // Jeśli pierwsze słowo zmieściłoby się w poprzednim wierszu, nowy wiersz zaczęto celowo.
      const word = t.split(' ')[0].length * (l.r - l.x) / Math.max(l.t.length, 1), edge = full && wide - left > 230 && wide > (l.edge || wide) * .6 ? wide : l.edge || wide, fits = p.r + word + l.size * .4 < edge - 4;
      more = !(cats && cat.test(t)) && (!fits || /^\p{Ll}/u.test(t) && (p.inDot || p.r > wide - 40 && /^\p{Lu}/u.test(p.t)) || /[,(]$/.test(p.t) && !p.inDot && p.r > wide - 60 || /,$/.test(p.t) && /^\d{4}$/.test(t));
    }
    if (more) out[out.length - 1] = /\p{L}-$/u.test(out.at(-1)) && /^\p{Ll}/u.test(t) ? out.at(-1).slice(0, -1) + t : out.at(-1) + ' ' + t; else out.push(t);
    p = { ...l, inDot: l.dot || more && p.inDot };
  }
  return out.map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const CITY = /^\p{Lu}[\p{L}.-]+(?:[ -]\p{Lu}[\p{L}.-]+){0,2}(?:, ?(?:\p{Lu}{2}|\p{Lu}[\p{L}. ]+))?$/u;
function describe(e, pieces, kind) {
  const yes = kind === 'edu' ? DEGREE : JOB; let bits = pieces.map(p => p.replace(/^[\s,|–—•·-]+|[\s,|–—•·-]+$/g, '')).filter(Boolean);
  const cut = (s, re) => { const m = s.split(re).map(x => x.trim()).filter(Boolean); return m.length > 1 ? m : null; };
  bits = bits.flatMap(b => cut(b, /\t|\s+\|\s+|\s+[•·]\s+/) || [b]);
  if (bits.length === 1) { const [b] = bits, m = cut(b, /\s+[–—-]\s+|\s+@\s+|\s+at\s+|\s+w firmie\s+/) || (kind !== 'edu' || ORG.test(b) ? (() => { const i = b.search(/,\s/); return i > 0 && (ORG.test(b.slice(i)) !== ORG.test(b.slice(0, i)) || yes.test(b.slice(0, i))) ? [b.slice(0, i), b.slice(i + 1).trim()] : null; })() : null); if (m) bits = m; }
  // Miasto stoi samo albo po przecinku za nazwą firmy.
  if (bits.length > 2) { const i = bits.findIndex((b, i) => i && CITY.test(b) && !ORG.test(b) && !yes.test(b) && b.length < 32 && (i > 1 || bits.length > 2 && bits.some((x, j) => j !== i && (ORG.test(x) || yes.test(x))))); const at = i > 0 ? i : -1; if (at > 0) e.city = bits.splice(at, 1)[0]; }
  let t = 0; if (bits.length > 1) { const a = bits[0], b = bits[1]; if (kind === 'edu' && ORG.test(a) && !ORG.test(b)) t = 1; else if (!yes.test(a) && yes.test(b) || ORG.test(a) && !ORG.test(b) && !yes.test(a)) t = 1; if (yes.test(a) && yes.test(b) && ORG.test(a) && !ORG.test(b)) t = 1; }
  else if (bits.length && ORG.test(bits[0]) && !yes.test(bits[0])) t = -1;
  e.title = t < 0 ? '' : bits[t] || ''; e.org = t < 0 ? bits[0] : bits[t ? 0 : 1] || '';
  if (!e.city && e.org) { const i = e.org.lastIndexOf(','), c = e.org.slice(i + 1).trim(); if (i > 1 && CITY.test(c) && !ORG.test(c)) { e.city = c; e.org = e.org.slice(0, i).trim(); const j = e.org.lastIndexOf(','), d = e.org.slice(j + 1).trim(); if (j > 1 && /^(\p{Lu}{2}|Polska|Poland)$/u.test(e.city) && CITY.test(d)) { e.city = d; e.org = e.org.slice(0, j).trim(); } } }
  if (kind === 'edu') e.title = e.title.replace(/^(kierunek|profil|specjalność|zawód)\s*:\s*/i, '').replace(/^\p{L}/u, x => x.toUpperCase());
  return bits.slice(2);
}
function entries(all, kind) {
  // Długi tytuł zawinięty do drugiego wiersza wraca do jednego.
  const lines = []; for (const l of all) { const p = lines.at(-1); if (p?.edge && p.bold && l.bold && !p.dot && !l.dot && l.gap < 1.6 && !dates(l.t, true) && !dates(p.t, true) && (p.r + l.t.split(' ')[0].length * p.size * .5 > p.edge || /\s(w|we|i|z|ze|na|do|ds\.|dla|of|and|in|for|at|und|für)$/i.test(p.t))) lines[lines.length - 1] = { ...p, t: p.t + ' ' + l.t, r: l.r, y: l.y }; else lines.push(l); }
  return split(lines, kind).map(e => {
    const [a, ...more] = e.desc.split('\n'); if (!e.title && e.org && a && a.length < 60 && (kind === 'edu' || JOB.test(a))) { e.title = a.replace(/^\p{L}/u, x => x.toUpperCase()); e.desc = more.join('\n'); }
    return e;
  }).filter(e => e.title || e.org || e.desc);
}
function split(lines, kind) {
  const one = kind !== 'exp', ds = lines.map(l => !l.dot || dates(l.t) ? dates(l.t, one && headish(l)) : null).map((d, i) => d && (lines[i].t.length - d.len < 110) && !(d.from === '' && lines[i].dot) ? d : null), at = ds.flatMap((d, i) => d ? [i] : []);
  const blank = () => ({ title: '', org: '', city: '', from: '', to: '', now: false, desc: '' });
  if (!at.length) {
    // Bez dat: nowy wpis zaczyna pogrubiony wiersz albo krótki wiersz nad listą punktów.
    const starts = lines.flatMap((l, i) => headish(l) && (l.bold && !lines[i - 1]?.bold || !l.bold && lines[i + 1]?.dot && !lines[i - 1]?.bold) ? [i] : []);
    const named = flow(lines).map(t => t.match(/^(\p{L}[^:]{1,48}?)(?::| [–—-]) (.{12,})$/u)); if (!starts.length && kind === 'projects' && named.length && named.every(Boolean)) return named.map(m => ({ ...blank(), title: m[1], desc: m[2] }));
    if (!starts.length) { const e = blank(); if (lines.length && headish(lines[0]) && lines.length < 4) { const more = describe(e, lines.slice(0, 2).map(l => l.t), kind); e.desc = [...more, ...flow(lines.slice(2))].join('\n'); } else e.desc = flow(lines).join('\n'); return lines.length ? [e] : []; }
    if (starts[0] > 0) starts[0] = 0;
    return starts.map((s, n) => { const part = lines.slice(s, starts[n + 1]), e = blank(); let k = 1; while (k < 2 && k < part.length && headish(part[k]) && part[k + 1]) k++; const more = describe(e, part.slice(0, k).map(l => l.t), kind); e.desc = [...more, ...flow(part.slice(k))].join('\n'); return e; });
  }
  const above = Math.min(at[0], 3), out = [];
  const starts = at.map((i, n) => { if (!n) return 0; let s = i, k = above; while (k-- > 0 && s - 1 > at[n - 1] && headish(lines[s - 1]) && !(lines[s].gap > 1.9 && lines[s - 1].gap < 1.75 && s < i)) s--; return s; });
  at.forEach((i, n) => {
    const e = blank(), d = ds[i], end = starts[n + 1] ?? lines.length, l = lines[i], left = (l.t.slice(0, d.at) + '\t' + l.t.slice(d.at + d.len)).replace(/^[\s,|–—-]+|[\s,|–—:-]+$/g, '').replace(/\s*\t\s*/g, '\t');
    e.from = when(d.from); if (new RegExp(`^${NOW}$`, 'iu').test(d.to)) e.now = true; else e.to = when(d.to);
    const pieces = [...lines.slice(starts[n], i).map(x => x.t), left].filter(x => x.trim()); let k = i + 1;
    const pair = s => { const c = s.search(/,\s/), a = s.slice(0, c), b = s.slice(c); return c > 0 && (kind === 'edu' ? ORG.test(a) !== ORG.test(b) : JOB.test(a) && !JOB.test(b) || ORG.test(b) && !ORG.test(a)); };
    const bits = () => pieces.length === 1 && pair(pieces[0]) ? 2 : pieces.join('\t').split(/\t|\s+\|\s+|\s+[–—-]\s+/).filter(x => x.trim()).length;
    // Gdy obok daty nie ma pary „stanowisko i firma”, brakująca część stoi w następnym wierszu.
    if (kind === 'projects' && k < end && bits() < 2 && /^\S+\.\p{L}{2,}\S*$/u.test(lines[k].t)) pieces.push(lines[k++].t);
    while (k < end && bits() < 2 && headish(lines[k]) && (k - i < 2 || !pieces.length || lines[k].bold || k - i < 3 && !left && Math.abs(lines[k].x - lines[k - 1].x) < 8) && (lines[k].bold || lines[k + 1] && k + 1 < end || kind !== 'exp' || ORG.test(lines[k].t))) pieces.push(lines[k++].t);
    const more = describe(e, pieces, kind); e.desc = [...more, ...flow(lines.slice(k, end))].join('\n'); out.push(e);
  });
  return out;
}

// ── Całość ───────────────────────────────────────────────────────
const TONGUES = /^(?:język\s+)?(polski|angielski|niemiecki|francuski|hiszpański|włoski|rosyjski|ukraiński|czeski|słowacki|niderlandzki|holenderski|norweski|szwedzki|duński|portugalski|chiński|japoński|arabski|turecki|koreański|english|german|french|spanish|italian|russian|ukrainian|polish|czech|dutch|norwegian|swedish|portuguese|chinese|japanese|mandarin|arabic|hindi|deutsch|englisch|französisch|spanisch|polnisch|russisch)\b/i;
function tongues(lines) {
  const out = []; for (const raw of lines.flatMap(l => l.t.split(TONGUES.test(l.t) && l.t.split(/[,;|•]/).filter(p => TONGUES.test(p.trim())).length > 1 ? /[,;|•]/ : /\n/))) {
    const t = raw.replace(/\t/g, ' ').trim(); if (!t) continue; const m = t.match(TONGUES);
    if (!m && out.length && !/: /.test(out.at(-1))) { out[out.length - 1] += ': ' + t; continue; }
    if (!m) { out.push(t); continue; } const level = t.slice(m[0].length).replace(/^[\s:–—,|-]+|[\s.]+$/g, '').replace(/^\((.*)\)$/, '$1'), n = m[1][0].toUpperCase() + m[1].slice(1); out.push(level ? `${n}: ${level}` : n);
  } return out.join('\n');
}
const caps = s => s === s.toUpperCase() ? low(s).replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase()) : s;
const words = s => low(s).match(/[\p{L}\d]{3,}/gu) || [];
function guess(text) { const n = re => (low(text).match(re) || []).length, s = { pl: n(/[ąćęłńśźż]/g) + n(/\b(oraz|przy|dla|jest|się)\b/g) * 3, en: n(/\b(the|and|with|for|of|in)\b/g) * 2, de: n(/\b(und|der|die|mit|für|bei)\b/g) * 2 + n(/[äöüß]/g), uk: n(/[іїєґ]/g) * 2, fr: n(/\b(et|les|des|pour|avec)\b/g) * 2, es: n(/\b(los|las|para|con|del)\b/g) * 2, it: n(/\b(gli|della|per|con|dei)\b/g) * 2, nl: n(/\b(het|een|van|voor|met)\b/g) * 2 }; const [k, v] = Object.entries(s).sort((a, b) => b[1] - a[1])[0]; return v > 3 ? k : 'pl'; }

function parse(lines) {
  // Nad pierwszą sekcją dane stoją często w dwóch kolumnach, każda komórka jest osobną informacją.
  // Etykieta w osobnym wierszu („Telefon:”) należy do wiersza pod nią.
  const tag = t => /:$/.test(t) && t.length < 30 && (LABEL.test(t) || PRIVATE.test(t) || /^(imię|name|full name)/i.test(t));
  lines = lines.reduce((o, l) => { const p = o.at(-1); if (p && tag(p.t) && !section(l.t) && !tag(l.t)) o[o.length - 1] = { ...l, t: p.t + ' ' + l.t }; else o.push(l); return o; }, []);
  const cut = lines.findIndex(l => { const h = section(l.t); return h && h !== 'who'; });
  lines = lines.map((l, i) => i < cut && CELL.test(l.t) ? { ...l, t: l.t.replace(CELL, '$1: ') } : l).flatMap((l, i) => i < cut && l.t.includes('\t') && !/:\s*\t/.test(l.t) ? l.t.split('\t').map(t => ({ ...l, t, row: MAIL.test(l.t) || TEL.test(l.t) })) : [l]);
  // Ozdobne inicjały (np. „IN” przy Imię Nazwisko) nie są treścią.
  const inits = new Set(lines.slice(0, 40).map(l => l.t.trim().split(/[\s-]+/)).filter(w => w.length > 1 && w.length < 5 && w.every(x => /^\p{Lu}\p{L}+$/u.test(x))).map(w => w.slice(0, 2).map(x => x[0]).join('')));
  lines = lines.filter(l => !(/^\p{Lu}{2}$/u.test(l.t.trim()) && l.size > 20 && inits.has(l.t.trim())));
  const raw = lines.map(l => l.t.replace(/\t/g, '   ')), size = [...lines].sort((a, b) => a.size - b.size)[lines.length >> 1]?.size || 10;
  const heads = lines.map(l => l.dot ? null : section(l.t)), known = lines.filter((l, i) => heads[i]), upper = s => /\p{L}{3}/u.test(s) && s === s.toUpperCase();
  // Nieznany nagłówek poznajemy po tym, że wygląda dokładnie jak znane.
  const like = l => known.length > 1 && !l.dot && l.t.length < 45 && !/[@\d]/.test(l.t) && known.filter(k => Math.abs(k.size - l.size) < .3 && k.bold === l.bold && upper(k.t) === upper(l.t) && Math.abs(k.x - l.x) < 4).length >= Math.max(2, known.length * .4) && (l.size > size + .8 || upper(l.t));
  const c = { email: '', phone: '', city: '', name: '', links: [], left: [] }, cv = { name: '', role: '', email: '', phone: '', city: '', links: '', summary: '', exp: [], edu: [], projects: [], skills: '', langs: '', certs: '', hobby: '', custom: [], rodo: false }, spare = [];
  // Imię i nazwisko to największy tekst na pierwszej stronie, który wygląda jak nazwisko.
  const nameish = l => { const t = l.t.replace(/\t/g, ' ').trim(); return !l.dot && t.length > 2 && t.length < 45 && !/[\d@:|/]/.test(t) && /^\p{Lu}/u.test(t) && t.split(/\s+/).length <= 5 && !section(t) && !/^(curriculum|resume|résumé|cv|życiorys|lebenslauf)/i.test(t); };
  const firstHead = heads.findIndex(h => h && h !== 'who'), pool = lines.map((l, i) => [l, i]).filter(([l, i]) => l.page === lines[0]?.page && nameish(l) && (l.size > size + 1 || i < 4)), big = Math.max(0, ...pool.map(([l]) => l.size)), top = pool.filter(([l]) => l.size > big - .6), used = new Set();
  if (top.length) { const [l, i] = top[0], next = lines[i + 1]; let n = l.t; used.add(i); if (!/\s/.test(n.trim()) && next && nameish(next) && Math.abs(next.size - l.size) < .6 && !/\s/.test(next.t.trim())) { n += ' ' + next.t; used.add(i + 1); } n = /^(\S ){3,}/.test(n) ? n.split(/\s{2,}|\t/).map(w => w.replace(/ /g, '')).join(' ') : n; cv.name = c.name = caps(n.replace(/\s+/g, ' ').trim());
    const r = Math.max(...used) + 1, role = lines[r]; if (role && !heads[r] && !role.dot && role.t.length < 90 && !MAIL.test(role.t) && !TEL.test(role.t) && !LINK.test(role.t) && !LABEL.test(role.t) && !ZIP.test(role.t) && !RODO.test(role.t) && !/[.!]$/.test(role.t) && !/^(ul|al|os)\. /i.test(role.t) && (JOB.test(role.t) || /^\p{L}+(ka|ista|log|arz|erz|owiec|ownik|cznik|wca)\b/u.test(role.t) || !PLACE.test(role.t) || role.size > size + .8)) { cv.role = upper(role.t) ? low(role.t).replace(/^\p{L}/u, x => x.toUpperCase()) : role.t.replace(/\t/g, ' '); used.add(r); } }
  const parts = []; let cur = { id: 'top', lines: [] }, rodo = null; parts.push(cur);
  lines.forEach((l, i) => {
    if (used.has(i)) { if (cur.id !== 'top') parts.push(cur = { id: 'top', lines: [] }); return; } const h = heads[i] || (i > Math.max(0, ...used) && firstHead >= 0 && like(l) ? 'own' : null);
    if (l.col && !h) parts.push(cur = { id: 'top', lines: [] });
    if (h) { rodo = null; parts.push(cur = { id: h, title: l.t, lines: [] }); return; }
    if (RODO.test(l.t) && !l.dot) { cv.rodo = true; rodo = [l]; return; } if (rodo && l.page === rodo.at(-1).page && l.gap < 2) { rodo.push(l); return; }
    rodo = null; cur.lines.push(l);
  });
  const text = {}; const add = (id, s) => { if (s) text[id] = text[id] ? text[id] + '\n' + s : s; };
  const list = ls => { const f = flow(ls); return f.length > 5 && f.every(x => x.length < 32) && !f.some(x => /:/.test(x)) ? f.join(', ') : f.join('\n'); };
  for (const p of parts) {
    if (p.id === 'top' || p.id === 'who') { const rest = []; for (const l of p.lines) { const sp = []; if (contact(l, c, sp, p.id === 'who')) rest.push(...sp); else if (l.row && !c.city && /^\p{Lu}[\p{L} .-]{2,30}$/u.test(l.t) && !JOB.test(l.t)) c.city = l.t; else rest.push(l); } p.lines = rest; const long = flow(rest); const talk = long.filter(t => t.length > 70 || /[.!]$/.test(t) && t.split(' ').length > 5); if (talk.length) add('summary', talk.join(' ')); spare.push(...long.filter(t => !talk.includes(t))); continue; }
    if (!p.lines.length) continue;
    if (p.id === 'summary') add('summary', flow(p.lines).join(' ')); else if (['exp', 'edu', 'projects'].includes(p.id)) cv[p.id].push(...entries(p.lines, p.id)); else if (p.id === 'langs') add('langs', tongues(p.lines)); else if (p.id === 'skills') add('skills', list(p.lines)); else if (p.id === 'hobby') add('hobby', flow(p.lines).join(', ')); else if (p.id === 'certs') add('certs', flow(p.lines).join('\n'));
    else if (p.id === 'own') cv.custom.push({ id: 'own-' + (cv.custom.length + 1) + 'i', kind: p.lines.filter(l => !l.dot && dates(l.t)).length ? 'entries' : p.lines.some(l => l.dot) || p.lines.length > 1 && p.lines.every(l => l.t.length < 60) ? 'bullets' : 'text', title: caps(p.title).replace(/^./, x => x.toUpperCase()), text: '', items: [], src: p.lines });
  }
  for (const o of cv.custom) { if (o.kind === 'entries') o.items = entries(o.src, 'exp'); else o.text = flow(o.src).join('\n'); delete o.src; }
  // Kontakt bywa też w stopce albo w innej sekcji.
  const all = raw.join('\n'); if (!c.email) c.email = all.match(MAIL)?.[0] || '';
  if (c.named) { if (cv.name && low(cv.name) !== low(c.named) && !cv.role) spare.push({ t: cv.name }); cv.name = caps(c.named); }
  Object.assign(cv, text, { email: c.email, phone: c.phone.replace(/\s+/g, ' '), city: c.city, links: c.links.join('\n') });
  // Czego nie ma w żadnym polu, o tym mówimy wprost.
  const have = new Set(words(JSON.stringify(cv).replace(/\\n/g, ' '))), lost = [];
  lines.forEach((l, i) => { if (heads[i] || RODO.test(l.t) || PRIVATE.test(l.t) || c.left.includes('Adres') && ZIP.test(l.t)) return; const w = words(l.t.replace(new RegExp(DATE, 'giu'), ' ').replace(new RegExp(NOW, 'giu'), ' ').replace(new RegExp(LABEL.source, 'i'), '')); if (w.length && w.filter(x => have.has(x)).length < w.length * .5 && !/^(curriculum|resume|cv\b|życiorys|strona \d|page \d)/i.test(l.t)) lost.push(l.t.replace(/\t/g, ' ')); });
  const rodoAt = lines.findIndex(l => RODO.test(l.t)); return { cv, lang: guess(all), skipped: [...new Set(c.left)], lost: lost.filter(t => !(rodoAt >= 0 && raw.slice(rodoAt, rodoAt + 6).some(r => r.replace(/\s+/g, ' ') === t.replace(/\s+/g, ' ')))), text: all };
}
return { fromPdf, fromDocx, parse };
})();
