import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, countLabel, inTime, nextEvent, sortByDate, weekday } from './dates.js';
import { escapeText, toICS } from './ics.js';

const ev = (date, extra) => ({ id: date, title: 't', date, endDate: null, time: null, endTime: null, venue: 'v', address: '', description: '', ...extra });
const today = '2026-12-22'; // Tuesday

test('local dates and year boundary', () => {
  assert.equal(weekday(today), 'torek');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(inTime(ev('2027-01-02'), 'mesec', today), false);
  assert.equal(inTime(ev('2027-01-02'), 'teden', '2026-12-29'), true);
  assert.equal(inTime(ev('2027-01-02'), '', today), true);
});
test('weekend and week (Monday start)', () => {
  assert.equal(inTime(ev('2026-12-26'), 'vikend', today), true);
  assert.equal(inTime(ev('2026-12-25'), 'vikend', today), false);
  assert.equal(inTime(ev('2026-12-27'), 'teden', today), true);
  assert.equal(inTime(ev('2026-12-28'), 'teden', today), false);
  assert.equal(inTime(ev('2026-12-26'), 'vikend', '2026-12-27'), false); // Saturday is gone on Sunday
});
test('multi-day events and past order', () => {
  const running = ev('2026-12-01', { endDate: '2027-01-05' });
  assert.equal(inTime(running, '', today), true);
  assert.equal(inTime(running, 'danes', today), true);
  assert.equal(inTime(running, 'pretekli', today), false);
  const past = sortByDate([ev('2026-11-01'), ev('2026-12-01')], 'pretekli', today);
  assert.deepEqual(past.map((e) => e.date), ['2026-12-01', '2026-11-01']);
});
test('Slovenian plurals', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 101, 102].map(countLabel), [
    '0 dogodkov', '1 dogodek', '2 dogodka', '3 dogodki', '4 dogodki', '5 dogodkov', '101 dogodek', '102 dogodka',
  ]);
});
test('.ics escaping, CRLF and exclusive all-day end', () => {
  assert.equal(escapeText('a\\b; c, d\ne'), 'a\\\\b\\; c\\, d\\ne');
  const ics = toICS(ev('2026-12-31', { title: 'Vino, kruh; sol', description: 'č'.repeat(100) }));
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n/);
  assert.ok(ics.includes('SUMMARY:Vino\\, kruh\\; sol\r\n'));
  assert.ok(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  assert.ok(!/[^\r]\n/.test(ics));
  assert.match(toICS(ev('2026-12-31', { time: '22:00', endTime: '01:00' })), /DTSTART:20261231T220000\r\nDTEND:20270101T010000/);
});

test('next event skips what already started today', () => {
  const morning = ev(today, { time: '09:00' }), evening = ev(today, { time: '18:00' }), tomorrow = ev('2026-12-23');
  const running = ev('2026-12-01', { endDate: '2027-01-05' });
  assert.equal(nextEvent([running, morning, evening, tomorrow], today, '12:00'), evening);
  assert.equal(nextEvent([running, morning, tomorrow], today, '12:00'), tomorrow);
  assert.equal(nextEvent([running, morning], today, '12:00'), running);
  assert.equal(nextEvent([morning], today, '12:00'), morning);
});
