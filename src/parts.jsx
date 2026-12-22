export const OFFICIAL = 'https://www.slovenskekonjice.si/objave/43';

export const MockTag = ({ event }) => (event.mock ? <span className="mock">Izmišljen primer</span> : null);

// A real link (open in new tab works); a plain click is handled in the page.
export function Link({ href, onGo, children, ...rest }) {
  const click = (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onGo();
  };
  return <a href={href} onClick={click} {...rest}>{children}</a>;
}

export const Mark = () => (
  <svg className="mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
    <path d="M8 29V14a8 10 0 0 1 16 0v15" fill="none" stroke="currentColor" strokeWidth="6" />
    <path className="mark-nails" d="M6.5 16h3M22.5 16h3M6.5 23h3M22.5 23h3" strokeWidth="1.8" />
  </svg>
);
