import { addDays, lastDay, place } from './dates.js';

export const escapeText = (text) =>
  String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

// RFC 5545: lines are at most 75 octets; continuation lines start with a space.
function fold(line) {
  const encoder = new TextEncoder();
  let out = '', size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) { out += '\r\n '; size = 1; }
    out += char;
    size += bytes;
  }
  return out;
}

const day = (iso) => iso.replaceAll('-', '');
const moment = (iso, time) => `${day(iso)}T${time.replace(':', '')}00`;

export function toICS(event, stamp = new Date()) {
  const { date, endDate, time, endTime } = event;
  let when;
  // A multi-day event without an end time has no sensible timed range, so it goes in as whole days.
  if (!time || (endDate && endDate !== date && !endTime)) {
    when = [`DTSTART;VALUE=DATE:${day(date)}`, `DTEND;VALUE=DATE:${day(addDays(lastDay(event), 1))}`];
  } else {
    when = [`DTSTART:${moment(date, time)}`];
    if (endTime) {
      const end = !endDate && endTime <= time ? addDays(date, 1) : lastDay(event);
      when.push(`DTEND:${moment(end, endTime)}`);
    }
  }
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//konjice-dogodki//SL', 'BEGIN:VEVENT',
    `UID:${event.id}@konjice-dogodki`,
    `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    ...when,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(place(event))}`,
    `DESCRIPTION:${escapeText((event.mock ? 'Izmišljen primer.\n' : '') + (event.description ?? ''))}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
