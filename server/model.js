// Osobny serwer z modelem Qwen. Dostaje pytania od strony (server/remote.js) i nie jest widoczny z internetu.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { conf } from './config.js';
import { ask, rest, sleep, start } from './llm.js';

export const serve = (engine = { start, ask, rest }) => createServer(async (req, res) => {
  const out = (status, data) => res.headersSent || res.destroyed || res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(data));
  const gone = new AbortController(); res.on('close', () => { if (!res.writableEnded) gone.abort(); }); // strona przerwała pytanie
  try {
    const began = Date.now(), took = what => console.log(`${what} ${((Date.now() - began) / 1000).toFixed(1).replace('.', ',')} s`); // same czasy, bez treści
    if (req.url === '/ready') { await engine.start(); if (Date.now() - began > 1000) took('Model wczytany, zajęło to'); return out(200, {}); }
    if (req.url === '/rest' && req.method === 'POST') { engine.rest(); return out(200, {}); }
    if (req.url !== '/ask' || req.method !== 'POST') return out(404, {});
    let s = ''; for await (const c of req.setEncoding('utf8')) if ((s += c).length > 2e5) return out(413, {});
    const answer = await engine.ask(JSON.parse(s), gone.signal); took('Odpowiedź na jedno pytanie,'); out(200, { answer });
  } catch (e) { if (!gone.signal.aborted) { console.error('Model:', e?.code || e?.name || 'błąd'); out(500, { code: e?.code }); } }
});
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const server = serve().listen(conf.port, conf.host, () => console.log('Serwer modelu działa.'));
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { sleep(); server.close(); server.closeAllConnections(); setTimeout(() => process.exit(), 1000).unref(); });
}
