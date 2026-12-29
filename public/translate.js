// Tłumaczenie: najpierw model wbudowany w przeglądarkę (Chrome, Edge), a gdy go nie ma, serwer z Azure.
const TR = (() => {
  let service; // nazwa usługi na serwerze albo null
  const server = () => service ??= fetch('api/translate').then(r => r.ok ? r.json() : {}).then(d => d.service || null).catch(() => null);

  async function engine(from, to) {
    if ('Translator' in self) try {
      if (await Translator.availability({ sourceLanguage: from, targetLanguage: to }) !== 'unavailable') return { kind: 'browser' };
    } catch {}
    const name = await server();
    return name ? { kind: 'server', name } : null;
  }

  async function run(eng, from, to, texts, progress) {
    if (eng.kind === 'browser') {
      const t = await Translator.create({ sourceLanguage: from, targetLanguage: to, monitor: m => m.addEventListener('downloadprogress', e => progress('Pobieranie słownika', e.loaded)) });
      try {
        const out = [];
        for (const s of texts) { out.push(await t.translate(s)); progress('Tłumaczenie', out.length / texts.length); }
        return out;
      } finally { t.destroy?.(); }
    }
    progress('Tłumaczenie', null);
    const r = await fetch('api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to, texts }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.texts?.length !== texts.length) throw new Error({ limit: 'Limit tłumaczeń został wyczerpany. Spróbuj później.', long: 'CV jest za długie, żeby przetłumaczyć je naraz.' }[d.error] || 'Tłumaczenie się nie udało. Spróbuj ponownie.');
    return d.texts;
  }

  // Tłumaczymy linia po linii, żeby punkty listy się nie skleiły. Imię, kontakt, miasta, firmy, uczelnie i daty zostają.
  function slots(c) {
    const out = [], add = (o, k) => { if (typeof o?.[k] === 'string' && o[k].trim()) out.push([o, k]); };
    for (const k of ['role', 'summary', 'skills', 'langs', 'certs', 'hobby']) add(c, k);
    for (const k of Object.keys(c.titles)) add(c.titles, k);
    for (const e of [...c.exp, ...c.edu, ...c.projects, ...c.custom.flatMap(s => s.items)]) { add(e, 'title'); add(e, 'desc'); }
    for (const s of c.custom) { add(s, 'title'); add(s, 'text'); }
    return out;
  }
  async function content(src, from, to, eng, progress) {
    const c = structuredClone(src), list = slots(c), H = CV.HEADS;
    if (c.rodoText.trim() === H[from].rodo) c.rodoText = H[to].rodo; else if (c.rodoText.trim()) list.push([c, 'rodoText']);
    const lines = [...new Set(list.flatMap(([o, k]) => o[k].split('\n').map(l => l.trim()).filter(Boolean)))];
    if (lines.length) {
      const res = await run(eng, from, to, lines, progress), map = new Map(lines.map((l, i) => [l, res[i]]));
      for (const [o, k] of list) o[k] = o[k].split('\n').map(l => map.get(l.trim()) ?? '').join('\n');
    }
    return c;
  }
  return { engine, content };
})();
