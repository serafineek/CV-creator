// Testy serwera: konta, zgody, zapis CV, limity i kolejka porównań. Baza w pamięci (albo TEST_DATABASE_URL), e-maile i model są podstawione.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
process.env.PORT = '34567'; process.env.PUBLIC_URL = 'http://localhost:34567'; process.env.DATA_DIR = 'memory://'; process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || ''; process.env.MATCH_PER_DAY = '3'; process.env.CVS_PER_USER = '3'; process.env.TRUST_PROXY = '1'; process.env.MODEL = 'off';
const { start, server } = await import('../server/index.js'), db = await import('../server/db.js'), mail = await import('../server/mail.js'), jobs = await import('../server/jobs.js');
const O = 'http://localhost:34567', box = [], run = Date.now().toString(36); let mailUp = true, addr = 0;
mail.setSender(async m => { if (!mailUp) throw new Error('x'); box.push(m); });
function client() {
  let jar = ''; const from = `10.0.0.${++addr}`;
  const call = async (method, path, body, head = {}) => {
    const r = await fetch(O + path, { method, headers: { ...(jar && { Cookie: jar }), 'X-Forwarded-For': from, ...(method !== 'GET' && { Origin: O }), ...(body !== undefined && { 'Content-Type': 'application/json' }), ...head }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    const c = r.headers.get('set-cookie'); if (c) jar = c.split(';')[0];
    return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
  };
  return { call, get jar() { return jar; }, set jar(v) { jar = v; } };
}
const link = (to, kind) => box.findLast(m => m.to === to && m.text.includes(`#${kind}=`)).text.match(new RegExp(`#${kind}=([\\w-]+)`))[1];
const reg = (email, password = 'dobre-haslo-1') => ({ email, password, terms: true, data: true });
async function member(name) { const c = client(), email = `${name}-${run}@example.com`; await c.call('POST', '/api/auth/register', reg(email)); await c.call('POST', '/api/auth/verify', { token: link(email, 'weryfikacja') }); assert.equal((await c.call('POST', '/api/auth/login', { email, password: 'dobre-haslo-1' })).status, 200); return { c, email }; }
const DOC = { v: 2, vers: { pl: { name: 'Anna' } } };
before(start); after(async () => { server.close(); server.closeAllConnections(); await db.shut(); });

test('rejestracja wymaga obu zgód, dobrego hasła i poprawnego adresu', async () => {
  const c = client(), e = `a-${run}@example.com`;
  assert.equal((await c.call('POST', '/api/auth/register', { ...reg(e), data: false })).body.error, 'consent');
  assert.equal((await c.call('POST', '/api/auth/register', { ...reg(e), terms: 'true' })).body.error, 'consent');
  assert.equal((await c.call('POST', '/api/auth/register', reg(e, 'krotkie'))).body.error, 'password');
  assert.equal((await c.call('POST', '/api/auth/register', reg('zly adres'))).body.error, 'email');
});
test('bez potwierdzenia e-maila nie można się zalogować, link działa raz', async () => {
  const c = client(), email = `b-${run}@example.com`;
  assert.equal((await c.call('POST', '/api/auth/register', reg(email.toUpperCase()))).status, 200);
  assert.equal((await c.call('POST', '/api/auth/login', { email, password: 'dobre-haslo-1' })).body.error, 'unverified');
  assert.equal((await c.call('POST', '/api/auth/login', { email, password: 'zle-haslo-zle' })).body.error, 'wrong');
  const t = link(email, 'weryfikacja');
  assert.equal((await c.call('POST', '/api/auth/verify', { token: t })).body.email, email);
  assert.equal((await c.call('POST', '/api/auth/verify', { token: t })).body.error, 'link');
  const r = await c.call('POST', '/api/auth/login', { email, password: 'dobre-haslo-1' });
  assert.equal(r.status, 200); assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  assert.equal((await c.call('GET', '/api/auth/me')).body.user.email, email);
  const row = await db.one('select pass, consent_version, consent_at from users where email = $1', email);
  assert.ok(!row.pass.includes('dobre-haslo')); assert.ok(row.consent_version && row.consent_at);
  assert.ok(!(await db.sql('select hash from sessions')).some(s => c.jar.includes(s.hash)));
});
test('istniejące konto nie jest zdradzane ani zmieniane przez ponowną rejestrację', async () => {
  const { email } = await member('c'), c = client();
  const r = await c.call('POST', '/api/auth/register', reg(email, 'inne-haslo-123')); assert.deepEqual([r.status, r.body], [200, { ok: true }]);
  assert.match(box.at(-1).subject, /już konto/);
  assert.equal((await c.call('POST', '/api/auth/login', { email, password: 'inne-haslo-123' })).body.error, 'wrong');
  const n = box.length, f = await c.call('POST', '/api/auth/forgot', { email: `nikt-${run}@example.com` }); assert.deepEqual(f.body, { ok: true }); assert.equal(box.length, n);
});
test('nowe hasło z linku wylogowuje wszystkie urządzenia', async () => {
  const { c, email } = await member('d'), x = client();
  await x.call('POST', '/api/auth/forgot', { email }); const t = link(email, 'reset');
  assert.equal((await x.call('POST', '/api/auth/reset', { token: t, password: 'krotkie' })).body.error, 'password');
  assert.equal((await x.call('POST', '/api/auth/reset', { token: t, password: 'zupelnie-nowe-1' })).status, 200);
  assert.equal((await c.call('GET', '/api/auth/me')).body.user, null);
  assert.equal((await x.call('POST', '/api/auth/reset', { token: t, password: 'zupelnie-nowe-2' })).body.error, 'link');
  assert.equal((await x.call('POST', '/api/auth/login', { email, password: 'zupelnie-nowe-1' })).status, 200);
});
test('wygasły link i wygasła sesja nie działają', async () => {
  const { c, email } = await member('e'); await c.call('POST', '/api/auth/forgot', { email });
  await db.sql("update tokens set expires_at = now() - interval '1 minute'"); assert.equal((await c.call('POST', '/api/auth/reset', { token: link(email, 'reset'), password: 'zupelnie-nowe-1' })).body.error, 'link');
  await db.sql("update sessions set expires_at = now() - interval '1 minute'"); assert.equal((await c.call('GET', '/api/auth/me')).body.user, null);
});
test('zapis CV: wersje, konflikt, limit i brak dostępu do cudzych', async () => {
  const { c } = await member('f'), { c: other } = await member('g');
  assert.equal((await client().call('GET', '/api/cvs')).status, 401);
  assert.equal((await c.call('PUT', '/api/cvs/main', { name: 'Główne', data: DOC })).body.rev, 1);
  assert.equal((await c.call('PUT', '/api/cvs/main', { name: 'Główne', data: DOC, rev: 1 })).body.rev, 2);
  assert.equal((await c.call('PUT', '/api/cvs/main', { name: 'Stare', data: DOC, rev: 1 })).body.error, 'conflict');
  assert.equal((await c.call('PUT', '/api/cvs/main', { name: 'Drugie', data: DOC })).body.error, 'conflict');
  assert.equal((await other.call('GET', '/api/cvs/main')).status, 404); assert.equal((await other.call('PUT', '/api/cvs/main', { name: 'x', data: DOC, rev: 2 })).body.error, 'conflict');
  await other.call('DELETE', '/api/cvs/main'); assert.equal((await c.call('GET', '/api/cvs/main')).body.data.vers.pl.name, 'Anna');
  assert.equal((await c.call('PUT', '/api/cvs/..%2f', { name: 'x', data: DOC })).status, 404); assert.equal((await c.call('PUT', '/api/cvs/j1', { name: 'x', data: { v: 1 } })).status, 400);
  await c.call('PUT', '/api/cvs/j1', { name: 'x', data: DOC }); await c.call('PUT', '/api/cvs/j2', { name: 'x', data: DOC }); assert.equal((await c.call('PUT', '/api/cvs/j3', { name: 'x', data: DOC })).body.error, 'many');
  assert.equal((await c.call('PUT', '/api/cvs/j1', { name: 'x', data: { ...DOC, z: 'x'.repeat(2.6e6) }, rev: 1 })).status, 413);
});
test('obca strona nie może nic zmienić', async () => {
  const { c } = await member('h');
  assert.equal((await c.call('PUT', '/api/cvs/main', { name: 'x', data: DOC }, { Origin: 'https://zla.example' })).status, 403);
  assert.equal((await c.call('POST', '/api/auth/logout', {}, { Origin: 'null' })).status, 403);
  assert.equal((await c.call('POST', '/api/auth/login', 'a=1', { 'Content-Type': 'text/plain' })).status, 415);
});
test('eksport i usunięcie konta kasują wszystkie dane', async () => {
  const { c, email } = await member('i'); await c.call('PUT', '/api/cvs/main', { name: 'Główne', data: DOC });
  const x = (await c.call('GET', '/api/auth/export')).body; assert.equal(x.konto.email, email); assert.equal(x.cv[0].tresc.vers.pl.name, 'Anna'); assert.ok(!JSON.stringify(x).includes('s1$'));
  const id = (await db.one('select id from users where email = $1', email)).id;
  assert.equal((await c.call('POST', '/api/auth/delete', { password: 'zle-haslo-zle' })).body.error, 'wrong'); assert.equal((await c.call('POST', '/api/auth/delete', { password: 'dobre-haslo-1' })).status, 200);
  for (const [t, k] of [['users', 'id'], ['cvs', 'user_id'], ['sessions', 'user_id'], ['tokens', 'user_id'], ['matches', 'user_id']]) assert.equal((await db.sql(`select 1 from ${t} where ${k} = $1`, id)).length, 0, t);
});
test('zmiana hasła wymaga obecnego hasła', async () => {
  const { c, email } = await member('j'); assert.equal((await c.call('POST', '/api/auth/password', { current: 'x', password: 'nowe-haslo-99' })).body.error, 'wrong');
  assert.equal((await c.call('POST', '/api/auth/password', { current: 'dobre-haslo-1', password: 'nowe-haslo-99' })).status, 200); assert.equal((await c.call('GET', '/api/auth/me')).body.user.email, email);
});
test('zgadywanie hasła jest blokowane', async () => {
  const email = `k-${run}@example.com`, c = client(); let last; for (let i = 0; i < 11; i++) last = await c.call('POST', '/api/auth/login', { email, password: 'zle-haslo-zle' }); assert.equal(last.status, 429);
});
test('gdy e-mail nie wyjdzie, użytkownik się o tym dowie', async () => { mailUp = false; const r = await client().call('POST', '/api/auth/register', reg(`l-${run}@example.com`)); mailUp = true; assert.equal(r.body.error, 'mail'); });

const CV = { role: 'Logistyk', skills: 'SAP, Microsoft Excel, planowanie transportu', langs: 'Angielski: C1', name: 'TAJNE-IMIE' }, AD = 'Szukamy osoby do działu logistyki w Łodzi.\nWymagania:\n- znajomość SAP\n- język angielski B2\n- prawo jazdy kat. B\n- znajomość AutoCAD\nOferujemy:\n- premie';
const finish = async (c, id) => { for (let i = 0; i < 100; i++) { const r = await c.call('GET', '/api/match/' + id); if (['done', 'fail'].includes(r.body.state)) return r.body; await new Promise(o => setTimeout(o, 20)); } throw new Error('za długo'); };
test('porównanie z ofertą: procent, braki, limit i prywatność', async () => {
  const { c } = await member('m'), { c: other } = await member('n'), seen = [];
  assert.equal((await c.call('POST', '/api/match', { cv: CV, ad: AD })).body.error, 'off');
  jobs.setEngine({ on: true, ask: async p => { seen.push(p.prefix + p.user); return p.user.includes('AutoCAD') ? { cytat: 'AutoCAD 2024', ocena: 'tak', wyjasnienie: '' } : { cytat: '', ocena: 'nie', wyjasnienie: 'W CV nie ma informacji o prawie jazdy.' }; } });
  assert.equal((await client().call('POST', '/api/match', { cv: CV, ad: AD })).status, 401); assert.equal((await c.call('POST', '/api/match', { cv: CV, ad: 'krótkie' })).body.error, 'ad');
  const { id } = (await c.call('POST', '/api/match', { cv: CV, ad: AD })).body, r = await finish(c, id);
  assert.deepEqual(r.result.items.map(x => x.status), ['yes', 'yes', 'no', 'no']); assert.equal(r.result.score, 50);
  assert.equal((await other.call('GET', '/api/match/' + id)).status, 404); assert.ok(!seen.join('').includes('TAJNE-IMIE'));
  jobs.setEngine({ on: true, ask: async () => { throw new Error('padł'); } });
  assert.equal((await finish(c, (await c.call('POST', '/api/match', { cv: CV, ad: AD })).body.id)).error, 'service'); assert.equal((await c.call('GET', '/api/match')).body.left, 2);
  jobs.setEngine({ on: true, ask: async () => null });
  for (let i = 0; i < 2; i++) await finish(c, (await c.call('POST', '/api/match', { cv: CV, ad: AD })).body.id);
  assert.equal((await c.call('POST', '/api/match', { cv: CV, ad: AD })).body.error, 'day');
});
test('przebieg porównania widzi tylko administrator, a logi nie mają treści', async t => {
  const { c, email } = await member('adm'), { c: other } = await member('zwykly'), { conf } = await import('../server/config.js'), log = t.mock.method(console, 'log', () => {});
  conf.admin = email; t.after(() => { conf.admin = ''; });
  jobs.setEngine({ on: true, wake: async () => {}, ask: async () => ({ cytat: '', ocena: 'nie', wyjasnienie: '' }) });
  const go = async x => (await finish(x, (await x.call('POST', '/api/match', { cv: CV, ad: AD })).body.id)).trace;
  const tr = await go(c); assert.deepEqual(tr.map(s => s.by || s.kind), ['wake', 'code', 'words', 'level', 'qwen', 'qwen', 'end']);
  assert.match(tr[4].question, /prawo jazdy/); assert.equal(tr[4].raw.ocena, 'nie'); assert.equal(await go(other), undefined);
  const text = log.mock.calls.map(x => x.arguments.join(' ')).join('\n'); assert.match(text, /wymaganie 4: nie \(Qwen/); assert.ok(!/SAP|AutoCAD|jazdy|Logistyk/.test(text), text);
});
test('strony mają nagłówki ochronne, a pliki spoza public nie wychodzą', async () => {
  for (const p of ['/', '/kreator', '/konto', '/regulamin', '/prywatnosc']) { const r = await fetch(O + p); assert.equal(r.status, 200, p); assert.match(r.headers.get('content-security-policy'), /default-src 'self'/); assert.ok(!(await r.text()).includes('{{'), p); }
  for (const p of ['/..%2fpackage.json', '/%2e%2e/server/config.js', '/.env', '/server/config.js']) assert.equal((await fetch(O + p)).status, 404, p);
});

test('link z e-maila widać na stronie tylko na własnym komputerze', async () => {
  const { request } = await import('node:http'), c = client(), email = `lok-${run}@example.com`;
  assert.match((await c.call('POST', '/api/auth/register', reg(email))).body.link, /^\/konto#weryfikacja=/);
  const out = await new Promise((ok, no) => { const r = request(O + '/api/auth/resend', { method: 'POST', headers: { Host: 'cv.example.com', Origin: O, 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.9.9' } }, m => { let s = ''; m.on('data', d => s += d).on('end', () => ok(JSON.parse(s))); }); r.on('error', no); r.end(JSON.stringify({ email })); });
  assert.deepEqual(out, { ok: true });
});
