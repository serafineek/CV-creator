// Uruchamia proces z modelem przy pierwszym użyciu i wyłącza go po czasie bezczynności.
import { fork } from 'node:child_process';
import { conf } from './config.js';
import { chat } from './match.js';

let child, ready, idle, no = 0; const wait = new Map();
export function start() {
  if (child) return ready;
  const c = child = fork(new URL('./llm-child.js', import.meta.url), [JSON.stringify({ path: conf.modelPath, threads: conf.modelThreads, gpu: conf.modelGpu })], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  ready = new Promise((ok, bad) => {
    c.on('message', m => { if (m.ready) return ok(); const w = wait.get(m.id); wait.delete(m.id); if (m.error) w?.bad(new Error(m.error)); else w?.ok(m.text); });
    c.on('exit', code => { if (child === c) child = null; const e = new Error('Model: proces zakończony, kod ' + code); bad(e); for (const w of wait.values()) w.bad(e); wait.clear(); });
  });
  ready.catch(() => {});
  return ready;
}
export function sleep() { clearTimeout(idle); child?.kill('SIGKILL'); child = null; }
// Po zakończeniu porównania model zapomina CV.
export function rest() { try { child?.send({ forget: true }); } catch {} clearTimeout(idle); idle = setTimeout(sleep, conf.modelIdle); idle.unref(); }
export async function ask(p, signal, ms = 180000) {
  clearTimeout(idle); await start(); signal?.throwIfAborted();
  const id = ++no, c = child, stop = () => { try { c?.send({ stop: true }); } catch {} };
  let late; const slow = setTimeout(() => { late = true; sleep(); }, ms); signal?.addEventListener('abort', stop, { once: true });
  try {
    const text = await new Promise((ok, bad) => { wait.set(id, { ok, bad }); c.send({ id, parts: chat(p), schema: p.schema, max: p.max }, e => e && bad(e)); });
    signal?.throwIfAborted();
    try { return JSON.parse(text); } catch { return null; }
  } catch (e) { signal?.throwIfAborted(); throw late ? Object.assign(new Error('slow'), { code: 'slow' }) : e; }
  finally { clearTimeout(slow); signal?.removeEventListener('abort', stop); }
}
