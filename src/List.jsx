import { TIMES, countLabel, dayNumber, lastDay, listDay, longDate, monthName, weekday, year } from './dates.js';
import { Link, MockTag } from './parts.jsx';

export function Filters({ cas, kategorija, categories, counts, total, count, active, onChange, onClear }) {
  const times = cas === 'vsi' ? [...TIMES, ['vsi', 'Vsi datumi']] : TIMES;
  return (
    <div className="filters">
      <div className="wrap filters-row">
        <div className="times" role="group" aria-label="Kdaj">
          {times.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={cas === value} onClick={() => onChange({ cas: value })}>{label}</button>
          ))}
        </div>
        <label className="pick pick-time">
          <span className="sr">Kdaj</span>
          <select value={cas} onChange={(e) => onChange({ cas: e.target.value })}>
            {times.map(([value, label]) => <option key={value} value={value}>{value ? label : 'Vsi prihajajoči'}</option>)}
          </select>
        </label>
        <label className="pick">
          <span className="sr">Kategorija</span>
          <select value={kategorija} onChange={(e) => onChange({ kategorija: e.target.value })}>
            <option value="">Vse kategorije ({total})</option>
            {categories.map((c) => <option key={c} value={c}>{c} ({counts[c] ?? 0})</option>)}
          </select>
        </label>
        <p className="count" aria-live="polite">{countLabel(count)}</p>
        {active && <button type="button" className="clear" onClick={onClear}>Počisti filtre</button>}
      </div>
    </div>
  );
}

function Row({ event, href, onOpen, flat, today }) {
  const day = listDay(event, today);
  const multi = lastDay(event) !== event.date;
  return (
    <li>
      <Link className="row" href={href} onGo={onOpen} data-id={event.id}>
        <time className="row-date" dateTime={day}>
          <span className="numeral">{dayNumber(day)}</span>
          <span className="row-weekday">{weekday(day)}</span>
          {flat && <span className="row-month">{monthName(day)} {year(day)}</span>}
        </time>
        <span className="row-main">
          <h3>{event.title}</h3>
          <span className="row-facts">
            {event.time && <span>ob {event.time}</span>}
            {multi && <span>od {longDate(event.date)} do {longDate(event.endDate)}</span>}
            <span>{event.venue}</span>
          </span>
          <MockTag event={event} />
        </span>
        <span className="row-category">{event.category}</span>
      </Link>
    </li>
  );
}

export function Programme({ events, flat, today, hrefFor, onOpen }) {
  const groups = [];
  for (const event of events) {
    const day = listDay(event, today);
    const title = flat ? 'Zadetki' : `${monthName(day)} ${year(day)}`;
    if (groups.at(-1)?.title !== title) groups.push({ title, events: [] });
    groups.at(-1).events.push(event);
  }
  return groups.map((group) => (
    <section key={group.title} className="month">
      <h2 className={flat ? 'sr' : 'month-title'}>{group.title}</h2>
      <ol>
        {group.events.map((event) => (
          <Row key={event.id} event={event} flat={flat} today={today} href={hrefFor(event.id)} onOpen={() => onOpen(event.id)} />
        ))}
      </ol>
    </section>
  ));
}
