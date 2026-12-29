// Konta: rejestracja z potwierdzeniem e-maila, logowanie, nowe hasło, eksport i usunięcie danych.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { conf } from './config.js';
import { one, sql } from './db.js';
import { mail } from './mail.js';
import { body, fail, forgive, ip, limit } from './http.js';

export const CONSENT = '2026-12-29'; // wersja regulaminu i polityki prywatności; zmień po każdej istotnej zmianie treści
const DAYS = 30, COOKIE = (conf.https ? '__Host-' : '') + 'sid';
const hash = t => createHash('sha256').update(t).digest('hex'), kdf = promisify(scrypt), COST = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const protect = async pass => { const salt = randomBytes(16); return `s1$${salt.toString('base64')}$${(await kdf(pass.normalize('NFKC'), salt, 32, COST)).toString('base64')}`; };
async function check(pass, stored) { const [, salt, key] = stored.split('$'), k = Buffer.from(key, 'base64'); return timingSafeEqual(await kdf(pass.normalize('NFKC'), Buffer.from(salt, 'base64'), 32, COST), k); }
const DUMMY = protect(randomBytes(12).toString('hex')); // nieznany adres trwa tyle samo co złe hasło
const address = v => { const m = typeof v === 'string' ? v.trim().toLowerCase() : ''; return m.length < 255 && /^[^\s@<>"(),;:\\]+@[^\s@<>"(),;:\\]+\.[^\s@.<>"(),;:\\]{2,}$/.test(m) ? m : fail(400, 'email'); };
const password = (v, email) => typeof v !== 'string' || v.length < 10 || v.length > 200 || v.toLowerCase() === email ? fail(400, 'password') : v;
const given = v => typeof v === 'string' && v.length <= 200 ? v : '';

async function token(user, kind, hours) {
  await sql('delete from tokens where user_id = $1 and kind = $2', user, kind);
  const t = randomBytes(32).toString('base64url');
  await sql("insert into tokens (hash, user_id, kind, expires_at) values ($1, $2, $3, now() + $4 * interval '1 hour')", hash(t), user, kind, hours);
  return t;
}
const take = async (t, kind) => typeof t === 'string' && t.length < 100 && (await one('delete from tokens where hash = $1 and kind = $2 and expires_at > now() returning user_id', hash(t), kind))?.user_id || fail(400, 'link');
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${conf.https ? '; Secure' : ''}`;
const sid = req => (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
export async function user(req) { const t = sid(req); return t ? await one('select u.id, u.email, u.created_at, u.consent_at, u.consent_version from sessions s join users u on u.id = s.user_id where s.hash = $1 and s.expires_at > now()', hash(t)) : undefined; }
export const need = async req => await user(req) || fail(401, 'login');
async function session(id, res) {
  const t = randomBytes(32).toString('base64url');
  await sql("insert into sessions (hash, user_id, expires_at) values ($1, $2, now() + $3 * interval '1 day')", hash(t), id, DAYS);
  res.setHeader('Set-Cookie', cookie(t, DAYS * 86400));
}
const sendVerify = async u => { limit('mail ' + u.email, 4, 60); const link = `${conf.origin}/konto#weryfikacja=${await token(u.id, 'verify', 24)}`; return await mail('verify', u.email, link) && link; };
// Na własnym komputerze, bez ustawionej poczty, link pokazujemy od razu na stronie. Na serwerze w internecie nigdy.
const shown = (req, link) => conf.local && !conf.smtp && !conf.acs && link && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '') ? { link: link.slice(conf.origin.length) } : {};
async function confirm(id, pass) { const u = await one('select email, pass from users where id = $1', id); limit('pass ' + id, 8, 15); if (!await check(given(pass), u.pass)) fail(403, 'wrong'); forgive('pass ' + id); return u; }

export const routes = {
  'GET /api/auth/me': async req => { const u = await user(req); return { user: u ? { email: u.email, since: u.created_at } : null }; },
  'POST /api/auth/register': async req => {
    limit('reg ' + ip(req), 10, 60); const b = await body(req), email = address(b.email), pass = password(b.password, email);
    if (b.terms !== true || b.data !== true) fail(400, 'consent');
    const key = await protect(pass), old = await one('select id, email, verified_at from users where email = $1', email);
    // Odpowiedź jest zawsze taka sama, żeby nie dało się sprawdzić, kto ma konto.
    if (old?.verified_at) { try { limit('mail ' + email, 4, 60); mail('exists', email); } catch {} return { ok: true }; }
    const u = await one(`insert into users (email, pass, consent_version, consent_at) values ($1, $2, $3, now())
      on conflict (email) do update set pass = excluded.pass, consent_version = excluded.consent_version, consent_at = now() where users.verified_at is null returning id, email`, email, key, CONSENT);
    const link = u && await sendVerify(u); if (u && !link) fail(502, 'mail');
    return { ok: true, ...shown(req, link) };
  },
  'POST /api/auth/resend': async req => {
    limit('reg ' + ip(req), 10, 60); const u = await one('select id, email from users where email = $1 and verified_at is null', address((await body(req)).email));
    const link = u && await sendVerify(u); return { ok: true, ...shown(req, link) };
  },
  'POST /api/auth/verify': async req => { const id = await take((await body(req)).token, 'verify'), u = await one('update users set verified_at = coalesce(verified_at, now()) where id = $1 returning email', id); return { email: u.email }; },
  'POST /api/auth/login': async (req, res) => {
    const b = await body(req), email = address(b.email); limit('ip ' + ip(req), 60, 15); limit('login ' + email, 10, 15);
    const u = await one('select id, email, pass, verified_at from users where email = $1', email), ok = await check(given(b.password), u?.pass || await DUMMY);
    if (!u || !ok) fail(403, 'wrong');
    if (!u.verified_at) fail(403, 'unverified');
    forgive('login ' + email); await session(u.id, res); return { user: { email } };
  },
  'POST /api/auth/logout': async (req, res) => { const t = sid(req); if (t) await sql('delete from sessions where hash = $1', hash(t)); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
  'POST /api/auth/forgot': async req => {
    const email = address((await body(req)).email); limit('reg ' + ip(req), 10, 60);
    const u = await one('select id from users where email = $1', email);
    if (u) { try { limit('mail ' + email, 4, 60); mail('reset', email, `${conf.origin}/konto#reset=${await token(u.id, 'reset', 1)}`); } catch {} }
    return { ok: true };
  },
  'POST /api/auth/reset': async req => {
    limit('ip ' + ip(req), 60, 15); const b = await body(req); password(b.password); const key = await protect(b.password), id = await take(b.token, 'reset');
    // Link z e-maila potwierdza też adres. Wszystkie stare sesje przestają działać.
    const u = await one('update users set pass = $2, verified_at = coalesce(verified_at, now()) where id = $1 returning email', id, key);
    await sql('delete from sessions where user_id = $1', id); await sql('delete from tokens where user_id = $1', id); mail('changed', u.email);
    return { email: u.email };
  },
  'POST /api/auth/password': async (req, res) => {
    const me = await need(req), b = await body(req), u = await confirm(me.id, b.current); password(b.password, u.email);
    await sql('update users set pass = $2 where id = $1', me.id, await protect(b.password)); await sql('delete from sessions where user_id = $1', me.id); await sql('delete from tokens where user_id = $1', me.id); await session(me.id, res); mail('changed', u.email); return { ok: true };
  },
  'POST /api/auth/delete': async (req, res) => { const me = await need(req); await confirm(me.id, (await body(req)).password); await sql('delete from users where id = $1', me.id); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
  'GET /api/auth/export': async (req, res) => {
    const me = await need(req); res.setHeader('Content-Disposition', 'attachment; filename="moje-dane-kreator-cv.json"');
    return { konto: { email: me.email, utworzono: me.created_at, zgoda_z_dnia: me.consent_at, wersja_dokumentow: me.consent_version }, cv: await sql('select id, name as nazwa, data as tresc, updated_at as zmieniono from cvs where user_id = $1 order by updated_at desc', me.id) };
  }
};
