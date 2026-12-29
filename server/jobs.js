// Kolejka porównań CV z ofertą. Model liczy jedno naraz, a przeglądarka co chwilę pyta o postęp.
import { randomUUID } from 'node:crypto';
import { conf } from './config.js';
import { need } from './auth.js';
import { one, sql } from './db.js';
import { body, fail } from './http.js';
import { ask, rest } from './llm.js';
import { LIMITS, factsOf, match } from './match.js';
import { remote } from './remote.js';

const jobs = new Map(), queue = []; let busy = false, engine = { ...(conf.modelUrl ? remote(conf.modelUrl) : { ask, rest }), on: conf.modelOn };
export const setEngine = e => { engine = e; };
const WORD = { yes: 'tak', part: 'częściowo', no: 'nie' }, sec = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
async function work() {
  if (busy) return; const j = queue.shift(); if (!j) return engine.rest?.();
  busy = true; j.state = 'run'; const { cv, ad } = j; j.cv = j.ad = null;
  // Do logów trafiają tylko kroki, oceny i czasy, bez treści CV i ogłoszenia. Pełny przebieg widzi administrator, tylko dla swoich porównań.
  const began = Date.now(); let no = 0;
  const note = s => {
    j.trace?.push(s); const who = s.by === 'qwen' ? `Qwen, ${sec(s.ms)}` : 'kod';
    console.log('Dopasowanie:', s.kind === 'wake' ? `model gotowy po ${sec(s.ms)}` : s.kind === 'needs' ? `wymagania: ${s.count} (${who})` : s.kind === 'need' ? `wymaganie ${++no}: ${WORD[s.status]} (${who})` : `koniec po ${sec(s.ms)}, wynik ${s.score}%`);
  };
  try {
    if (engine.wake) { j.text = 'Uruchamiam model, po przerwie trwa to kilka minut'; await engine.wake(j.stop.signal); note({ kind: 'wake', ms: Date.now() - began }); }
    j.result = await match(p => engine.ask(p, j.stop.signal), cv, ad, (text, part) => { j.text = text; j.part = part; }, note); note({ kind: 'end', ms: Date.now() - began, score: j.result.score }); j.state = 'done';
  }
  catch (e) {
    j.state = 'fail'; j.error = j.stop.signal.aborted ? 'stop' : e.code || 'service';
    if (!['stop', 'needs'].includes(j.error)) console.error('Dopasowanie:', e.code || e.name || 'błąd');
    await sql('update matches set n = greatest(n - 1, 0) where user_id = $1 and day = $2', j.user, j.day).catch(() => {}); // nieudana próba nie zużywa limitu
  }
  busy = false; setTimeout(() => jobs.delete(j.id), 15 * 60000).unref(); work();
}
export const info = async req => { const me = await need(req), r = await one('select n from matches where user_id = $1 and day = current_date', me.id); return { on: engine.on, left: Math.max(0, conf.matchPerDay - (r?.n || 0)), max: conf.matchPerDay }; };
export async function create(req) {
  const me = await need(req); if (!engine.on) fail(503, 'off');
  const b = await body(req, 3e5), ad = typeof b.ad === 'string' ? b.ad.trim() : '';
  if (ad.length < 80 || ad.length > LIMITS.ad) fail(400, 'ad');
  if (!b.cv || typeof b.cv !== 'object' || factsOf(b.cv).length < 40) fail(400, 'cv');
  if ([...jobs.values()].some(j => j.user === me.id && ['wait', 'run'].includes(j.state))) fail(409, 'active');
  if (queue.length >= conf.matchQueue) fail(503, 'busy');
  const row = await one('insert into matches (user_id, day, n) values ($1, current_date, 1) on conflict (user_id, day) do update set n = matches.n + 1 where matches.n < $2 returning day', me.id, conf.matchPerDay);
  if (!row) fail(429, 'day', { max: conf.matchPerDay });
  const j = { id: randomUUID(), user: me.id, day: row.day, cv: b.cv, ad, state: 'wait', text: 'Czekam na swoją kolej', part: 0, stop: new AbortController(), ...(conf.admin && me.email.toLowerCase() === conf.admin && { trace: [] }) };
  jobs.set(j.id, j); queue.push(j); work();
  return { id: j.id };
}
export async function item(req, res, id) {
  const me = await need(req), j = jobs.get(id); if (!j || j.user !== me.id) fail(404, 'none');
  if (req.method === 'DELETE') { const at = queue.indexOf(j); j.stop.abort(); if (at >= 0) { queue.splice(at, 1); jobs.delete(id); await sql('update matches set n = greatest(n - 1, 0) where user_id = $1 and day = $2', j.user, j.day); } return { ok: true }; }
  if (req.method !== 'GET') fail(405, 'method');
  return { state: j.state, text: j.text, part: j.part, ahead: queue.indexOf(j) + 1, error: j.error, result: j.result, trace: j.trace };
}
