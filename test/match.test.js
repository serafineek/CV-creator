import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, language, listed, obvious, score } from '../server/match.js';
test('lista wymagań z nagłówków, z mile widzianymi i bez benefitów', () => {
  const a = listed('Opis firmy\nNasze wymagania\nprawo jazdy\nmin. 2 lata pracy\n\nMile widziane\nkurs X\nTo oferujemy\nkarta sportowa'); assert.deepEqual(a, [{ text: 'prawo jazdy', nice: false }, { text: 'min. 2 lata pracy', nice: false }, { text: 'kurs X', nice: true }]);
  assert.deepEqual(listed('Szukamy spedytora z prawem jazdy.'), []);
});
test('poziom języka porównuje kod', () => {
  assert.equal(language('niemiecki min. B2', 'Angielski: C1\nNiemiecki: B1').status, 'part'); assert.equal(language('angielski B2', 'Angielski: C1').status, 'yes'); assert.equal(language('rosyjski B1', 'Angielski: C1').status, 'no'); assert.equal(language('znajomość SAP', 'Angielski: C1'), null);
});
test('ocena bez prawdziwego cytatu z CV się nie liczy', () => {
  assert.equal(judge('prawo jazdy', { cytat: 'prawo jazdy kat. B', ocena: 'tak' }, 'SAP, Excel').status, 'no'); assert.equal(judge('obsługa SAP', { cytat: 'SAP', ocena: 'tak' }, 'SAP, Excel').status, 'yes'); assert.equal(judge('cokolwiek', null, 'SAP').status, 'no');
  assert.equal(judge('prawo jazdy kat. B', { cytat: 'Obsługa wózka', ocena: 'tak' }, 'Obsługa wózka').status, 'no'); assert.equal(judge('prawo jazdy kat. B', { cytat: 'Prawo jazdy: B', ocena: 'tak' }, 'Prawo jazdy: B').status, 'yes');
  assert.equal(obvious('minimum 5 lat w SAP', 'SAP'), '');
});
test('procent: obowiązkowe liczą się podwójnie, częściowe za połowę', () => {
  assert.equal(score([{ status: 'yes' }, { status: 'no', nice: true }]), 67); assert.equal(score([{ status: 'part' }, { status: 'part' }]), 50); assert.equal(score([]), 0);
});
