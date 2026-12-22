import { MONTHS, MONTHS_GENITIVE, WEEKDAYS, lastDay, parseDate } from './dates.js';

export const normalize = (text) =>
  String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');
const words = (text) => normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];

// Exact and prefix tie, so "koncert" lists events by date, not by which word form they use.
const EXACT = 0, STEM = 1, TYPO = 2, NONE = 3;
const FUNCTION_WORDS = new Set('v na ob za in pri z s k h o do od iz po'.split(' '));

const NAMES = [...MONTHS, ...MONTHS_GENITIVE].map(normalize);
const NAMED_DATE = new RegExp(`(?<![\\p{L}\\p{N}])(\\d{1,2})\\.?\\s*(${NAMES.join('|')})(?!\\p{L})(?:\\s+(\\d{4}))?`, 'gu');
const NUMERIC_DATE = /(?<![\p{L}\p{N}])(\d{1,2})\s*\.\s*(\d{1,2})(?!\d)\.?(?:\s*(\d{4}))?/gu;

// Takes "28. 12. 2026" or "28 decembra" out of the query; day always comes first.
function splitDates(query) {
  const dates = [];
  const take = (all, day, month, year) => {
    const m = /^\d/.test(month) ? Number(month) : (NAMES.indexOf(month) % 12) + 1;
    if (day < 1 || day > 31 || m < 1 || m > 12) return all;
    dates.push({ monthDay: `${String(m).padStart(2, '0')}-${day.padStart(2, '0')}`, year });
    return ' ';
  };
  const rest = normalize(query).replace(NAMED_DATE, take).replace(NUMERIC_DATE, take);
  return { dates, rest };
}

function onDate(event, { monthDay, year }) {
  const years = year ? [year] : [event.date.slice(0, 4), lastDay(event).slice(0, 4)];
  return years.some((y) => event.date <= `${y}-${monthDay}` && `${y}-${monthDay}` <= lastDay(event));
}

// Slovenian endings: at least 4 shared letters, at most 2 left over on each side.
function sharesStem(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i >= 4 && a.length - i <= 2 && b.length - i <= 2;
}

// One insertion, deletion, substitution or swap of neighbours.
function oneTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const tail = (x, y) => a.slice(i + x) === b.slice(i + y);
  return tail(1, 1) || tail(1, 0) || tail(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && tail(2, 2));
}

function level(word, token) {
  if (token.startsWith(word)) return EXACT;
  if (/\d/.test(word)) return NONE; // numbers never match loosely
  if (sharesStem(word, token)) return STEM;
  if (word.length >= 5 && /^\p{L}+$/u.test(word) && oneTypo(word, token)) return TYPO;
  return NONE;
}

function dateWords(event) {
  return [event.date, lastDay(event)].flatMap((iso) => {
    const d = parseDate(iso);
    return [MONTHS[d.getMonth()], WEEKDAYS[d.getDay()], d.getFullYear()];
  });
}

// In ranking order: title, category, venue, everything else.
const fields = (e) => [
  words(e.title), words(e.category), words(e.venue),
  words([e.address, e.description, e.organizer, e.price, ...dateWords(e)].join(' ')),
];

/** Returns [{event, score}] for events matching every query word; lower score is better. */
export function search(events, query) {
  const { dates, rest } = splitDates(query);
  const all = words(rest);
  const content = all.filter((word) => !FUNCTION_WORDS.has(word));
  const wanted = content.length || dates.length ? content : all;
  const indexed = events
    .filter((event) => dates.every((date) => onDate(event, date)))
    .map((event) => ({ event, fields: fields(event) }));
  const scores = new Map(indexed.map((entry) => [entry, 0]));

  for (const word of wanted) {
    const found = indexed.map((entry) => {
      let best = { level: NONE, score: Infinity };
      entry.fields.forEach((tokens, field) => {
        for (const token of tokens) {
          const l = level(word, token);
          // A real match in any field beats a typo match in a better one.
          const score = (l === TYPO ? 100 : 0) + field * 4 + l;
          if (l < NONE && score < best.score) best = { level: l, score };
        }
      });
      return best;
    });
    const typoAllowed = found.every((f) => f.level >= TYPO);
    indexed.forEach((entry, i) => {
      const { level: l, score } = found[i];
      if (l === NONE || (l === TYPO && !typoAllowed)) scores.delete(entry);
      else if (scores.has(entry)) scores.set(entry, scores.get(entry) + score);
    });
  }
  return [...scores].map(([entry, score]) => ({ event: entry.event, score }));
}
