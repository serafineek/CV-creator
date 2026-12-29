// Połączenie z osobnym serwerem modelu (MODEL_URL). Na Azure ten serwer śpi, więc pierwsze pytanie najpierw go budzi.
import { setTimeout as pause } from 'node:timers/promises';

export function remote(base, { patience = 360000, gap = 3000 } = {}) {
  const call = (path, signal, ms, data) => fetch(new URL(path, base), { method: data ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: data && JSON.stringify(data), redirect: 'error', signal: AbortSignal.any([AbortSignal.timeout(ms), ...(signal ? [signal] : [])]) });
  async function wake(signal) {
    for (const end = Date.now() + patience; ;) {
      const r = await call('/ready', signal, 230000).catch(() => null); signal?.throwIfAborted();
      await r?.body?.cancel(); if (r?.ok) return;
      if (Date.now() > end) throw Object.assign(new Error('Model nie odpowiada'), { code: 'slow' });
      await pause(gap, null, { signal });
    }
  }
  async function ask(p, signal) {
    let r; try { r = await call('/ask', signal, 200000, { prefix: p.prefix, user: p.user, schema: p.schema, max: p.max }); }
    catch (e) { signal?.throwIfAborted(); throw e.name === 'TimeoutError' ? Object.assign(new Error('slow'), { code: 'slow' }) : e; }
    const d = await r.json().catch(() => ({})); signal?.throwIfAborted();
    if (!r.ok) throw Object.assign(new Error('Model: HTTP ' + r.status), { code: d.code });
    return d.answer;
  }
  return { on: true, wake, ask, rest: () => { call('/rest', null, 10000, {}).then(r => r.body?.cancel()).catch(() => {}); } };
}
