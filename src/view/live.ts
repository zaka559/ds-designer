/** Added to each page while it is served. The page on disk does not change. */
export const LIVE_JS = String.raw`(() => {
  const version = document.currentScript.dataset.version;

  // The names come from the start page, and stay when a link opens another page.
  const small = window.name === 'ds-small';
  // Many moving backgrounds at once are too much for a computer, so the small pictures stand still.
  if (small) {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query) => real(/prefers-reduced-motion/.test(query) ? (/no-preference/.test(query) ? 'not all' : 'all') : query);
  }
  // A scrollbar would take 15 px of the 390 px in the phone rim.
  if (small || window.name === 'ds-phone') {
    const style = document.createElement('style');
    style.textContent = 'html, body { scrollbar-width: none !important; }';
    document.head.append(style);
  }

  let note, timer;
  function say(text) {
    if (!note) {
      note = document.createElement('div');
      note.setAttribute('role', 'status');
      document.body.append(note);
    }
    note.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; left: 50%; bottom: 20px; transform: translateX(-50%); box-sizing: border-box; width: max-content; max-width: calc(100vw - 32px); padding: 10px 14px; border-radius: 8px; background: #1c1c1c; color: #fff; font: 14px/1.4 system-ui, sans-serif; overflow-wrap: anywhere;';
    note.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { note.style.display = 'none'; }, 4000);
  }

  // The text for the note when an address or a mark leaves the design.
  function target(element, address) {
    const mark = element.closest('[data-leaves]');
    if (mark) return mark.dataset.leaves || address || 'another page';
    if (!address) return undefined;
    let url;
    try { url = new URL(address, document.baseURI); } catch { return address; }
    return url.origin === location.origin || ['javascript:', 'data:', 'blob:'].includes(url.protocol) ? undefined : url.href;
  }
  function stop(event, where) {
    event.preventDefault();
    event.stopImmediatePropagation();
    say('Leaves the design: ' + where);
  }
  function click(event) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a, area');
    const where = target(event.target, link && (link.getAttribute('href') ?? link.getAttribute('xlink:href')));
    // A click into a marked form is not a way out. Sending it is.
    if (where && !(event.target.closest('[data-leaves]') instanceof HTMLFormElement)) stop(event, where);
  }
  addEventListener('click', click, true);
  addEventListener('auxclick', click, true);
  addEventListener('submit', (event) => {
    const where = target(event.target, event.submitter?.getAttribute('formaction') ?? event.target.getAttribute('action'));
    if (where) stop(event, where);
  }, true);
  addEventListener('submit', (event) => {
    if (event.defaultPrevented || (event.submitter?.formMethod || event.target.method) !== 'post') return;
    event.preventDefault();
    say('Nothing is sent from a design.');
  });

  // The start page loads its small pictures again itself.
  if (version && !small) {
    setInterval(async () => {
      if (document.hidden) return;
      try {
        const now = await (await fetch('/_ds/version')).text();
        if (now !== version) location.reload();
      } catch { /* the live view was closed */ }
    }, 1000);
  }
})();
`;
