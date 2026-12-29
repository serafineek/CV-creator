// Pomocnicze funkcje dla tras API.
import { conf } from './config.js';
export class Fail extends Error { constructor(status, error, more) { super(error); this.status = status; this.body = { error, ...more }; } }
export const fail = (status, error, more) => { throw new Fail(status, error, more); };
export async function body(req, max = 1e5) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) fail(415, 'type');
  const chunks = []; let size = 0;
  for await (const c of req) { if ((size += c.length) > max) fail(413, 'long'); chunks.push(c); }
  let b; try { b = JSON.parse(Buffer.concat(chunks)); } catch { fail(400, 'bad'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) fail(400, 'bad');
  return b;
}
// Za serwerem pośredniczącym (Azure) prawdziwy adres jest w ostatnim wpisie nagłówka, który on dodał.
export const ip = req => conf.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() || req.socket.remoteAddress || '?';
// Zmiany przyjmujemy tylko z własnej strony, żeby obca strona nie mogła działać na czyimś koncie.
export const sameSite = req => { if (req.headers.origin !== conf.origin && !(conf.local && req.headers.origin === `http://${req.headers.host}`)) fail(403, 'origin'); };
const hits = new Map();
export function limit(key, max, minutes) {
  const now = Date.now(); if (hits.size > 20000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  let h = hits.get(key); if (!h || h.until < now) hits.set(key, h = { n: 0, until: now + minutes * 60000 });
  if (++h.n > max) fail(429, 'limit', { minutes: Math.ceil((h.until - now) / 60000) });
}
export const forgive = key => hits.delete(key);
