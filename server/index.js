// Serwer kreatora: strony, konta, zapis CV, tłumaczenie i porównanie z ofertą.
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { conf, problems } from './config.js';
import * as db from './db.js';
import * as auth from './auth.js';
import * as cvs from './cvs.js';
import * as jobs from './jobs.js';
import * as translate from './translate.js';
import { Fail, fail, sameSite } from './http.js';
import { sleep } from './llm.js';

const root = new URL('../public/', import.meta.url), pack = promisify(gzip);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };
const PAGES = { '/': 'index.html', '/kreator': 'kreator.html', '/konto': 'konto.html', '/regulamin': 'regulamin.html', '/prywatnosc': 'prywatnosc.html' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Opener-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  ...(conf.https && { 'Strict-Transport-Security': 'max-age=31536000' })
};
const API = {
  ...auth.routes, 'GET /api/cvs': cvs.list, 'GET /api/match': jobs.info, 'POST /api/match': jobs.create, 'GET /api/translate': translate.info, 'POST /api/translate': translate.run,
  'GET /api/health': async () => { await db.one('select 1 as ok'); return { ok: true }; }
};
const ITEMS = [[/^\/api\/cvs\/([^/]+)$/, cvs.item], [/^\/api\/match\/([^/]+)$/, jobs.item]];

async function api(req, res, path) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!['GET', 'HEAD'].includes(req.method)) sameSite(req);
    let f = API[`${req.method} ${path}`], id;
    if (!f) for (const [re, g] of ITEMS) { const m = path.match(re); if (m) { f = g; id = m[1]; } }
    const out = JSON.stringify(await (f || fail(404, 'none'))(req, res, id));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(out);
  } catch (e) {
    if (!(e instanceof Fail)) console.error('Błąd:', req.method, path.replace(/\/[^/]{12,}/g, '/…'), e?.code || e?.name);
    if (!req.complete) res.setHeader('Connection', 'close');
    res.writeHead(e.status || 500, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(e.body || { error: 'server' }));
  }
}

const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fill = s => s.replace(/\{\{(\w+)\}\}/g, (_, k) => esc({ NAZWA: conf.operator.name || '[uzupełnij OPERATOR_NAME]', ADRES: conf.operator.address || '[uzupełnij OPERATOR_ADDRESS]', EMAIL: conf.operator.email || '[uzupełnij OPERATOR_EMAIL]', HOSTING: conf.hosting || 'Microsoft Azure', DATA: auth.CONSENT, STRONA: conf.origin }[k] ?? ''));
const cache = new Map();
async function file(path) {
  if (cache.has(path)) return cache.get(path);
  const url = new URL('.' + (PAGES[path] ? '/' + PAGES[path] : path), root); if (!url.href.startsWith(root.href) || !PAGES[path] && url.pathname.endsWith('.html')) return null;
  let data = await readFile(url).catch(() => null); if (!data) return null;
  const ext = extname(url.pathname); if (ext === '.html') data = Buffer.from(fill(data.toString()));
  const f = { data, type: TYPES[ext] || 'application/octet-stream', tag: `"${createHash('sha256').update(data).digest('base64url').slice(0, 20)}"`, zip: ['.html', '.js', '.mjs', '.css', '.svg'].includes(ext) ? await pack(data) : null };
  if (!conf.local) cache.set(path, f);
  return f;
}
export const server = createServer(async (req, res) => {
  try {
    for (const k in HEADERS) res.setHeader(k, HEADERS[k]);
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) return await api(req, res, path);
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    // Logowanie działa tylko pod adresem z PUBLIC_URL, więc stary adres i wersja z www prowadzą do niego.
    if (!conf.local && req.headers.host !== new URL(conf.origin).host) return res.writeHead(302, { Location: conf.origin + (req.url.startsWith('/') ? req.url : '/') }).end();
    const f = await file(decodeURIComponent(path));
    if (!f) return res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nie ma takiej strony.');
    res.setHeader('ETag', f.tag); res.setHeader('Cache-Control', 'no-cache'); res.setHeader('Vary', 'Accept-Encoding');
    if (req.headers['if-none-match'] === f.tag) return res.writeHead(304).end();
    const zip = f.zip && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), data = zip ? f.zip : f.data;
    res.writeHead(200, { 'Content-Type': f.type, 'Content-Length': data.length, ...(zip && { 'Content-Encoding': 'gzip' }) }).end(req.method === 'HEAD' ? undefined : data);
  } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
});
export async function start() {
  const bad = problems(); if (bad.length) { console.error('Serwer nie wystartował:\n- ' + bad.join('\n- ')); process.exit(1); }
  await db.open(); await db.tidy(); setInterval(() => db.tidy().catch(e => console.error('Sprzątanie:', e.code || e.name)), 6 * 36e5).unref();
  await new Promise(ok => server.listen(conf.port, conf.host, ok));
  console.log(`Kreator CV: ${conf.origin}\nBaza: ${conf.databaseUrl ? 'PostgreSQL' : 'plik w folderze data (tylko do testów)'}\nPorównanie z ofertą: ${conf.modelOn ? 'włączone' : 'wyłączone, brakuje pliku modelu (npm run model)'}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  await start();
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { sleep(); server.close(); server.closeAllConnections(); db.shut()?.finally(() => process.exit()); setTimeout(() => process.exit(), 5000).unref(); });
}
