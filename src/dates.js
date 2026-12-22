// Dates stay "YYYY-MM-DD" strings (they sort and compare as text); Date objects are only built from parts, in local time.
export const MONTHS = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
export const MONTHS_GENITIVE = ['januarja', 'februarja', 'marca', 'aprila', 'maja', 'junija', 'julija', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];
export const WEEKDAYS = ['nedelja', 'ponedeljek', 'torek', 'sreda', 'četrtek', 'petek', 'sobota'];

export const TIMES = [
  ['', 'Vse'], ['danes', 'Danes'], ['jutri', 'Jutri'], ['teden', 'Ta teden'],
  ['vikend', 'Ta vikend'], ['mesec', 'Ta mesec'], ['pretekli', 'Pretekli'],
];

export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISO(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(iso, n) {
  const date = parseDate(iso);
  date.setDate(date.getDate() + n);
  return toISO(date);
}

export const weekday = (iso) => WEEKDAYS[parseDate(iso).getDay()];
export const monthName = (iso) => MONTHS[parseDate(iso).getMonth()];
export const dayNumber = (iso) => parseDate(iso).getDate();
export const year = (iso) => parseDate(iso).getFullYear();
export const longDate = (iso) => `${dayNumber(iso)}. ${MONTHS_GENITIVE[parseDate(iso).getMonth()]} ${year(iso)}`;

// Addresses often repeat the venue name; don't print it twice.
export function place({ venue, address }) {
  if (!address) return venue;
  return address.startsWith(venue) ? address : `${venue}, ${address}`;
}

export const lastDay = (event) => event.endDate || event.date;
// An event that is already running is listed under today, not under the month it started in.
export const listDay = (event, today) => (event.date < today && lastDay(event) >= today ? today : event.date);

function range(cas, today) {
  const sinceMonday = (parseDate(today).getDay() + 6) % 7;
  const sunday = addDays(today, 6 - sinceMonday);
  switch (cas) {
    case 'danes': return [today, today];
    case 'jutri': return [addDays(today, 1), addDays(today, 1)];
    case 'teden': return [today, sunday];
    case 'vikend': return [sinceMonday === 6 ? today : addDays(sunday, -1), sunday];
    case 'mesec': {
      const d = parseDate(today);
      return [today, toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
    }
    default: return [today, '9999-12-31'];
  }
}

export function inTime(event, cas, today) {
  if (cas === 'vsi') return true;
  if (cas === 'pretekli') return lastDay(event) < today;
  const [from, to] = range(cas, today);
  return event.date <= to && lastDay(event) >= from;
}

export function sortByDate(events, cas, today) {
  const key = (e) => `${cas === 'pretekli' || cas === 'vsi' ? e.date : listDay(e, today)} ${e.time || ''}`;
  const sorted = [...events].sort((a, b) => key(a).localeCompare(key(b)));
  return cas === 'pretekli' ? sorted.reverse() : sorted;
}

// `events` must already be sorted and hold nothing that has ended; `now` is "HH:MM".
export function nextEvent(events, today, now) {
  return events.find((e) => e.date > today || (e.date === today && (!e.time || e.time >= now)))
    ?? events.find((e) => lastDay(e) > today)
    ?? events[0];
}

const FORMS = { one: 'dogodek', two: 'dogodka', few: 'dogodki', other: 'dogodkov' };
const plural = new Intl.PluralRules('sl');
export const countLabel = (n) => `${n} ${FORMS[plural.select(n)]}`;
