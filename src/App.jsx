import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TIMES, countLabel, dayNumber, inTime, lastDay, monthName, nextEvent, sortByDate, toISO, weekday } from './dates.js';
import { search } from './search.js';
import { Filters, Programme } from './List.jsx';
import { Detail, NotFound } from './Detail.jsx';
import { Link, Mark, MockTag, OFFICIAL } from './parts.jsx';

const SITE = 'Dogodki v Slovenskih Konjicah';
const CAS = [...TIMES.map(([value]) => value), 'vsi'];

function readURL(categories) {
  const p = new URLSearchParams(location.search);
  const cas = p.get('cas') ?? '';
  const kategorija = p.get('kategorija') ?? '';
  return {
    q: (p.get('q') ?? '').slice(0, 100),
    cas: CAS.includes(cas) ? cas : '',
    kategorija: categories.includes(kategorija) ? kategorija : '',
    dogodek: p.get('dogodek') ?? '',
  };
}

function toHref(state) {
  const p = new URLSearchParams(Object.entries(state).filter(([, v]) => v));
  return location.pathname + (p.size ? `?${p}` : '');
}

export default function App({ events }) {
  const categories = useMemo(() => [...new Set(events.map((e) => e.category))].sort((a, b) => a.localeCompare(b, 'sl')), [events]);
  const [state, setState] = useState(() => readURL(categories));
  const restore = useRef(null);
  const results = useRef(null);
  const today = toISO(new Date());
  const { q, cas, kategorija, dogodek } = state;

  useEffect(() => {
    history.scrollRestoration = 'manual';
    const onPop = () => {
      restore.current = history.state ?? {};
      setState(readURL(categories));
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, [categories]);

  useLayoutEffect(() => {
    const saved = restore.current;
    if (!saved) return;
    restore.current = null;
    scrollTo({ top: saved.y ?? 0, behavior: 'instant' });
    if (saved.opened) document.querySelector(`[data-id="${CSS.escape(saved.opened)}"]`)?.focus({ preventScroll: true });
  }, [state]);

  const current = events.find((e) => e.id === dogodek);
  useEffect(() => {
    document.title = current ? `${current.title} | ${SITE}` : `${SITE} (neuradni koncept)`;
  }, [current]);

  const change = (patch) => {
    const next = { ...state, ...patch };
    history.replaceState(history.state, '', toHref(next));
    setState(next);
    // Filtering from deep in the list: start again at the first result.
    if (!('q' in patch) && results.current?.getBoundingClientRect().top < 0) results.current.scrollIntoView();
  };
  const clear = () => change({ q: '', cas: '', kategorija: '' });

  const hrefFor = (id) => toHref({ ...state, dogodek: id });
  const open = (id) => {
    // Remember where the list was, so Back lands on the same row.
    if (!dogodek) history.replaceState({ y: scrollY, opened: id }, '');
    // Only an entry reached straight from the list may use history.back() for "back to programme".
    history.pushState({ fromList: !dogodek }, '', hrefFor(id));
    setState({ ...state, dogodek: id });
    scrollTo({ top: 0, behavior: 'instant' });
  };
  const backHref = toHref({ ...state, dogodek: '' });
  const back = () => {
    if (history.state?.fromList) return history.back();
    history.pushState(null, '', backHref);
    setState({ ...state, dogodek: '' });
    scrollTo({ top: 0, behavior: 'instant' });
  };

  const matches = useMemo(() => search(events, q), [events, q]);
  const inRange = matches.filter((m) => inTime(m.event, cas, today));
  const counts = {};
  for (const { event } of inRange) counts[event.category] = (counts[event.category] ?? 0) + 1;
  const hits = inRange.filter((m) => !kategorija || m.event.category === kategorija);
  const searching = q.trim() !== '';
  let list = sortByDate(hits.map((m) => m.event), cas, today);
  if (searching) {
    const score = new Map(hits.map((m) => [m.event, m.score]));
    list = list.sort((a, b) => score.get(a) - score.get(b));
  }
  const active = searching || cas !== '' || kategorija !== '';
  const upcoming = sortByDate(events.filter((e) => lastDay(e) >= today), '', today);
  const next = nextEvent(upcoming, today, new Date().toTimeString().slice(0, 5));

  const toResults = (e) => {
    e.preventDefault();
    document.activeElement.blur();
    results.current.scrollIntoView();
    results.current.focus({ preventScroll: true });
  };

  return (
    <>
      <a className="skip" href="#main">Preskoči na vsebino</a>
      <p className="notice">
        Neuradni koncept prenove. Podatki so posnetek z dne 22. 12. 2026. <a href={OFFICIAL}>Uradna stran</a>
      </p>
      <header className="site-head">
        <div className="wrap">
          <Link className="brand" href={location.pathname} onGo={() => { history.pushState(null, '', location.pathname); setState(readURL(categories)); scrollTo({ top: 0, behavior: 'instant' }); }}>
            <Mark /> Slovenske Konjice
          </Link>
          <nav aria-label="Uradne strani">
            <a href="https://www.slovenskekonjice.si/objave/8">Novice</a>
            <a href="http://tic.konjice.si/">Turizem</a>
            <a href="https://www.slovenskekonjice.si/">Občina</a>
            <a className="add" href={OFFICIAL}>Dodaj dogodek</a>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex="-1">
        {dogodek && current && (
          <Detail event={current} others={upcoming.filter((e) => e.id !== current.id).slice(0, 3)} backHref={backHref} onBack={back} hrefFor={hrefFor} onOpen={open} />
        )}
        {dogodek && !current && <NotFound backHref={backHref} onBack={back} />}
        {!dogodek && (
          <>
            <div className={active ? 'hero is-active' : 'hero'}>
              <div className="wrap">
                <div>
                  <h1>Kaj se dogaja v Konjicah</h1>
                  <form role="search" onSubmit={toResults}>
                    <label htmlFor="q">Poiščite po naslovu, kraju, kategoriji ali dnevu</label>
                    <input id="q" type="search" value={q} maxLength="100" autoComplete="off" enterKeyHint="search" placeholder="npr. koncert sobota" onChange={(e) => change({ q: e.target.value })} />
                  </form>
                </div>
                {next && !active && (
                  <Link className="next" href={hrefFor(next.id)} onGo={() => open(next.id)} data-id={next.id}>
                    <time className="next-date" dateTime={next.date}>
                      <span className="numeral">{dayNumber(next.date)}</span>
                      <span>{monthName(next.date)}</span>
                    </time>
                    <span className="next-info">
                      <span>Naslednji dogodek</span>
                      <h2>{next.title}</h2>
                      <span>{weekday(next.date)}{next.time && ` ob ${next.time}`}</span>
                      <span>{next.venue}</span>
                      <MockTag event={next} />
                    </span>
                  </Link>
                )}
              </div>
            </div>

            <Filters cas={cas} kategorija={kategorija} categories={categories} counts={counts} total={inRange.length} count={list.length} active={active} onChange={change} onClear={clear} />

            <div className="wrap results" ref={results} tabIndex="-1">
              {list.length ? (
                <Programme events={list} flat={searching} today={today} hrefFor={hrefFor} onOpen={open} />
              ) : (
                <div className="empty">
                  <h2>Ni zadetkov</h2>
                  <p>{searching ? `Za »${q.trim()}« ni dogodkov pri izbranih pogojih.` : 'Za izbrane pogoje ni dogodkov.'}</p>
                  {matches.length > 0 && (cas !== 'vsi' || kategorija) && (
                    <button type="button" className="btn" onClick={() => change({ cas: 'vsi', kategorija: '' })}>
                      Išči po vseh datumih in kategorijah ({countLabel(matches.length)})
                    </button>
                  )}
                  {active && <button type="button" className="btn btn-quiet" onClick={clear}>Počisti filtre</button>}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="site-foot">
        <div className="wrap">
          <p>Neuradni koncept prenove, ki ga je pripravil <a href="https://jakobudovic.github.io/">Jakob Udovič</a>.</p>
          <p><a href="https://www.slovenskekonjice.si/">Uradna stran Občine Slovenske Konjice</a></p>
        </div>
      </footer>
    </>
  );
}
