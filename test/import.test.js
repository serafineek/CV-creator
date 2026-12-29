import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import '../public/import.js';
const { fromPdf, parse } = globalThis.CVIN;
// Osoby w plikach są zmyślone.
const read = async name => { const b = await readFile(new URL(`cv/${name}.pdf`, import.meta.url)); return parse(await fromPdf(pdfjs, new Uint8Array(b).buffer)); };
const typed = text => parse(text.split('\n').map((t, i) => ({ t: t.replace(/^\* /, ''), dot: t.startsWith('* '), x: 0, r: 0, y: -i, size: i ? 11 : 20, bold: false, gap: 1.2, page: 1, para: true })));

test('dwie kolumny, rozstrzelone nagłówki', async () => {
  const { cv, lost } = await read('dwie-kolumny');
  assert.equal(cv.name, 'Anna Nowak'); assert.equal(cv.role, 'Specjalistka ds. sprzedaży'); assert.deepEqual([cv.email, cv.phone, cv.city], ['anna.nowak@example.com', '+48 600 700 800', 'Kraków']);
  assert.deepEqual(cv.exp.map(e => [e.title, e.org, e.city, e.from, e.to, e.now]), [['Specjalistka ds. sprzedaży', 'Meble Kraków Sp. z o.o.', 'Kraków', '03.2021', '', true], ['Doradca klienta', 'Salon Komfort', 'Tarnów', '06.2018', '02.2021', false]]);
  assert.equal(cv.exp[0].desc.split('\n').length, 2); assert.equal(cv.langs, 'Angielski: C1 zaawansowany\nNiemiecki: B1 średni'); assert.equal(cv.rodo, true); assert.deepEqual(lost, []);
});
test('etykiety i daty po lewej, data urodzenia pominięta', async () => {
  const { cv, lost, skipped } = await read('daty-po-lewej');
  assert.equal(cv.name, 'Piotr Wiśniewski'); assert.equal(cv.city, 'Rzeszów'); assert.deepEqual(cv.exp.map(e => e.org), ['Logistyka Wschód S.A.', 'Zakład Mięsny Karol']);
  assert.deepEqual([cv.edu[0].title, cv.edu[0].org], ['Technik mechanik', 'Technikum Mechaniczne w Jaśle']); assert.deepEqual(skipped, ['Data urodzenia', 'Adres']); assert.deepEqual(lost, []); assert.ok(!JSON.stringify(cv).includes('1990'));
});
test('skan bez tekstu ma własny komunikat', () => assert.rejects(read('skan'), { code: 'scan' }));
test('angielskie CV i nieznana sekcja', () => {
  const { cv, lang } = typed('Jane Example\nBackend Developer\njane@example.com | +44 20 7946 0958 | Leeds\nWORK EXPERIENCE\nDeveloper, Example Ltd\nMar 2021 - Present\n* Built the billing system for the whole company\nEDUCATION\nBSc Physics, University of Leeds\n2015 - 2018\nLANGUAGES\nEnglish (native), Polish (B1)\nAWARDS\n* Best newcomer of the year');
  assert.equal(lang, 'en'); assert.deepEqual([cv.exp[0].title, cv.exp[0].org, cv.exp[0].from, cv.exp[0].now], ['Developer', 'Example Ltd', '03.2021', true]); assert.deepEqual([cv.edu[0].title, cv.edu[0].org], ['BSc Physics', 'University of Leeds']);
  assert.equal(cv.langs, 'English: native\nPolish: B1'); assert.deepEqual(cv.custom.map(s => [s.title, s.text]), [['Awards', 'Best newcomer of the year']]);
});
