// Strona i model na osobnych serwerach: pytanie, przerwanie, błąd i czekanie, aż model się obudzi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { serve } from '../server/model.js';
import { remote } from '../server/remote.js';

const up = s => new Promise(ok => s.listen(0, '127.0.0.1', () => ok('http://127.0.0.1:' + s.address().port)));
const P = { prefix: 'CV', user: 'WYMAGANIE: SAP', schema: { type: 'object' }, max: 5 };
test('pytanie i odpowiedź przechodzą między serwerami', async t => {
  let seen, rested = 0; const s = serve({ start: async () => {}, rest: () => rested++, ask: async p => (seen = p, { ocena: 'tak' }) }); t.after(() => s.close());
  const m = remote(await up(s)); await m.wake(); assert.deepEqual(await m.ask(P), { ocena: 'tak' }); assert.deepEqual(seen, P);
  m.rest(); for (let i = 0; i < 100 && !rested; i++) await new Promise(o => setTimeout(o, 10)); assert.equal(rested, 1);
});
test('przerwanie i błąd modelu docierają na drugą stronę', async t => {
  let stopped, slow = true; const s = serve({ start: async () => {}, rest() {}, ask: (p, signal) => slow ? new Promise((_, no) => signal.addEventListener('abort', () => { stopped = true; no(signal.reason); })) : Promise.reject(Object.assign(new Error('x'), { code: 'slow' })) }); t.after(() => s.close());
  const m = remote(await up(s)), stop = new AbortController(); setTimeout(() => stop.abort(), 50);
  await assert.rejects(m.ask(P, stop.signal), { name: 'AbortError' }); for (let i = 0; i < 100 && !stopped; i++) await new Promise(o => setTimeout(o, 10)); assert.ok(stopped);
  slow = false; await assert.rejects(m.ask(P), { code: 'slow' });
});
test('strona czeka, aż serwer modelu wstanie, ale nie bez końca', async t => {
  let n = 0; const s = createServer((q, r) => r.writeHead(++n < 3 ? 503 : 200).end('{}')); t.after(() => s.close()); const url = await up(s);
  await remote(url, { gap: 5 }).wake(); assert.equal(n, 3);
  n = -1e9; await assert.rejects(remote(url, { patience: 40, gap: 5 }).wake(), { code: 'slow' });
  const stop = new AbortController(); setTimeout(() => stop.abort(), 30); await assert.rejects(remote(url, { gap: 5 }).wake(stop.signal), { name: 'AbortError' });
});
