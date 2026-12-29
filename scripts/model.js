// Pobiera model Qwen3.5-4B (około 2,6 GB) do folderu models i sprawdza, czy plik jest dokładnie tym, którego używa projekt.
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const NAME = 'Qwen3.5-4B-Q4_0.gguf', SHA = '298fcb5fe7a77ccc79745ae24751560c5ac56874caff4bb39b1f2055bd72b8bb', REV = 'e87f176479d0855a907a41277aca2f8ee7a09523';
const dir = new URL('../models/', import.meta.url), file = new URL(NAME, dir), part = new URL(NAME + '.part', dir);
if (existsSync(file)) {
  const h = createHash('sha256'); await pipeline(createReadStream(file), h);
  if (h.digest('hex') === SHA) { console.log('Model jest już pobrany.'); process.exit(); }
}
await mkdir(dir, { recursive: true });
const r = await fetch(`https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/${REV}/${NAME}`);
if (!r.ok) throw new Error('Nie udało się pobrać modelu: HTTP ' + r.status);
const all = +r.headers.get('content-length'), hash = createHash('sha256'); let got = 0, shown = -1;
await pipeline(Readable.fromWeb(r.body), new Transform({ transform(c, _, cb) { hash.update(c); got += c.length; const p = Math.floor(got / all * 20) * 5; if (p !== shown) console.log(`Pobrano ${shown = p}%`); cb(null, c); } }), createWriteStream(part));
if (hash.digest('hex') !== SHA) { await rm(part); throw new Error('Pobrany plik jest uszkodzony. Spróbuj ponownie.'); }
await rename(part, file);
console.log('Model jest gotowy.');
