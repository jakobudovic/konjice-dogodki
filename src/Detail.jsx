import { useEffect, useRef, useState } from 'react';
import { dayNumber, lastDay, longDate, monthName, place, weekday, year } from './dates.js';
import { toICS } from './ics.js';
import { Link, MockTag, OFFICIAL } from './parts.jsx';

function download(event) {
  const url = URL.createObjectURL(new Blob([toICS(event)], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${event.id}.ics` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function CopyLink() {
  const [state, setState] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setState('ok');
    } catch {
      setState('fail');
    }
  };
  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={copy}>{state === 'ok' ? 'Povezava je kopirana' : 'Kopiraj povezavo'}</button>
      <p className="copy-status" role="status">
        {state === 'ok' && <span className="sr">Povezava je kopirana.</span>}
        {state === 'fail' && <>Kopiranje ni uspelo. Povezavo kopirajte ročno: <span className="url">{location.href}</span></>}
      </p>
    </>
  );
}

export function Detail({ event, others, backHref, onBack, hrefFor, onOpen }) {
  const heading = useRef(null);
  useEffect(() => heading.current.focus({ preventScroll: true }), [event.id]);
  const multi = lastDay(event) !== event.date;
  const map = `https://www.openstreetmap.org/search?query=${encodeURIComponent(event.address ? place(event) : `${event.venue}, Slovenske Konjice`)}`;
  return (
    <article className="detail" key={event.id}>
      <header className="detail-head">
        <div className="wrap">
          <Link className="back" href={backHref} onGo={onBack}>Nazaj na program</Link>
          <div className="detail-poster">
            <time className="detail-date" dateTime={event.date}>
              <span className="numeral">{dayNumber(event.date)}</span>
              <span>{weekday(event.date)}, {monthName(event.date)} {year(event.date)}</span>
            </time>
            <div>
              <h1 ref={heading} tabIndex="-1">{event.title}</h1>
              <p className="detail-when">
                {multi ? <>od {longDate(event.date)} do {longDate(event.endDate)}</> : longDate(event.date)}
                {event.time && <>, ob {event.time}{event.endTime && `–${event.endTime}`}</>}
              </p>
              <p className="detail-where">{place(event)}</p>
              <MockTag event={event} />
            </div>
          </div>
        </div>
      </header>

      <div className="wrap detail-body">
        <div>
          <p className="category">{event.category}</p>
          {event.description && <p className="description">{event.description}</p>}
          {(event.price || event.organizer) && (
            <dl>
              {event.price && <><dt>Vstopnina</dt><dd>{event.price}</dd></>}
              {event.organizer && <><dt>Organizator</dt><dd>{event.organizer}</dd></>}
            </dl>
          )}
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => download(event)}>Dodaj v koledar</button>
          <CopyLink key={event.id} />
          <a href={map} target="_blank" rel="noreferrer">Pokaži na zemljevidu</a>
          {/^https?:\/\//.test(event.url ?? '') && <a href={event.url} target="_blank" rel="noreferrer">Izvirna objava</a>}
        </div>
      </div>

      {others.length > 0 && (
        <section className="wrap more">
          <h2>Še v programu</h2>
          <ul>
            {others.map((o) => (
              <li key={o.id}>
                <Link href={hrefFor(o.id)} onGo={() => onOpen(o.id)}>
                  <span className="numeral">{dayNumber(o.date)}</span>
                  <span>
                    <h3>{o.title}</h3>
                    <span className="more-facts">{weekday(o.date)}, {longDate(o.date)}</span>
                    <MockTag event={o} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

export function NotFound({ backHref, onBack }) {
  return (
    <div className="wrap empty">
      <h1>Tega dogodka ni v programu</h1>
      <p>Povezava je morda napačna ali pa dogodek ni več objavljen. Preverite program ali <a href={OFFICIAL}>uradni koledar</a>.</p>
      <Link className="btn" href={backHref} onGo={onBack}>Nazaj na program</Link>
    </div>
  );
}
