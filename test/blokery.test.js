import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

// Filtry przeciw reklamom i zgodom ukrywają elementy po nazwie. Lista „pl###ad” schowała kiedyś pole na treść ogłoszenia.
test('nazwy elementów nie wyglądają jak reklama ani baner zgody', async () => {
  const dir = new URL('../public/', import.meta.url), files = (await readdir(dir)).filter(f => /\.(html|js)$/.test(f) && !f.startsWith('fonts'));
  const text = (await Promise.all(files.map(f => readFile(new URL(f, dir), 'utf8')))).join('\n');
  const names = [...text.matchAll(/\b(?:id|class)="([^"$]+)"/g)].flatMap(m => m[1].split(/\s+/));
  assert.ok(names.length > 50); assert.deepEqual(names.filter(n => /^(ads?$|ads?[-_]|adv|banner|reklam|sponsor|promo|popup|cookie|consent|gdpr|rodo)/i.test(n)), []);
});
