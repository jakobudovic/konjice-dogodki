import { test } from 'node:test';
import assert from 'node:assert/strict';
import { search } from './search.js';

const event = (id, extra) => ({
  id, title: 'Dogodek', date: '2027-01-09', endDate: null, category: 'Ostalo',
  venue: 'Dvorec', address: '', description: '', organizer: null, ...extra,
});
const events = [
  event('a', { title: 'Recital: Nina Balažic' }),
  event('b', { title: 'Nika Zorjan v živo', category: 'Koncerti' }),
  event('c', { title: 'Pravljična ura', category: 'Za otroke' }),
  event('d', { title: 'Večer smeha', category: 'Gledališke komedije' }),
  event('e', { title: 'Koncertni večer', date: '2026-12-26' }),
  event('f', { title: 'Đurđevdan', description: 'Glasba v parku' }),
];
const ids = (q) => search(events, q).sort((x, y) => x.score - y.score).map((r) => r.event.id);

test('ignores case and diacritics, including đ', () => {
  assert.deepEqual(ids('BALAZIC'), ['a']);
  assert.deepEqual(ids('durdevdan'), ['f']);
});
test('all words, any order', () => {
  assert.deepEqual(ids('zorjan nika'), ['b']);
  assert.deepEqual(ids('nika balazic'), []);
});
test('Slovenian endings', () => {
  assert.deepEqual(ids('otroci'), ['c']);
  assert.deepEqual(ids('komedija'), ['d']);
  assert.deepEqual(ids('koncert'), ['e', 'b']); // title before category
});
test('one typo or swap, only from 5 letters and only without a better match', () => {
  assert.deepEqual(ids('zorjna'), ['b']);
  assert.deepEqual(ids('balazik'), ['a']);
  assert.deepEqual(ids('nikx'), []);
  const close = [event('x', { title: 'Marko' }), event('y', { title: 'Marka' }), event('z', { title: 'Narko' })];
  assert.deepEqual(search(close, 'marko').map((r) => r.event.id), ['x', 'y']); // Narko is only a typo away, so it stays out
});
test('month and weekday names', () => {
  assert.deepEqual(ids('december'), ['e']);
  assert.deepEqual(ids('sobota koncertni'), ['e', 'b']);
});
test('non-match and empty query', () => {
  assert.deepEqual(ids('vaterpolo'), []);
  assert.equal(search(events, '  ').length, events.length);
});

const january = event('j', { title: 'Koncertni cikel', date: '2027-01-12' });
const march = event('m', { title: 'Koncert pihalnega orkestra', date: '2027-03-28' });
const saturday = event('s', { title: 'Koncert', date: '2026-12-26', price: 'Vstop prost' });
const span = event('r', { title: 'Razstava v parku', date: '2026-12-27', endDate: '2027-01-03' });
const december = event('d', { title: 'Sejem 2012', date: '2026-12-01' });
const extra = [january, march, saturday, span, december];
const found = (q) => search(extra, q).map((r) => r.event.id);

test('exact and prefix tie, so date order decides', () => {
  const [a, b] = search([january, march], 'koncert');
  assert.equal(a.score, b.score);
});
test('Slovenian function words are ignored next to other words', () => {
  assert.deepEqual(found('koncert v soboto'), ['s']);
  assert.deepEqual(found('v soboto'), found('soboto'));
  assert.deepEqual(found('v januarju'), found('januarju'));
  assert.deepEqual(found('v'), ['s', 'r']); // only function words: an ordinary query
});
test('dates: numeric and named, day first, ranges included', () => {
  for (const q of ['26. december', '26.12.', '26. 12. 2026', '26 decembra']) assert.deepEqual(found(q), ['s'], q);
  assert.deepEqual(found('31.12.'), ['r']);
  assert.deepEqual(found('2.1.'), ['r']);
  assert.deepEqual(found('12.1.'), ['j']);
  assert.deepEqual(found('koncert 26.12.'), ['s']);
  assert.deepEqual(found('razstava 26.12.'), []);
  assert.deepEqual(found('26.12.2027'), []);
});
test('numbers never match by stem or typo', () => {
  assert.deepEqual(found('2013'), []);
  assert.deepEqual(found('20123'), []);
});
test('price is searchable', () => assert.deepEqual(found('vstop prost'), ['s']));
test('month with year', () => {
  assert.deepEqual(ids('december 2026'), ['e']);
  assert.deepEqual(ids('december 2027'), []);
});
