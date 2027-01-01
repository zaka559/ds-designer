import { SIZES, type Design } from '../design.js';

const esc = (text: string): string => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const HEAD = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
/** Neutral on purpose, so that it does not mix with the design. The look follows shadcn/ui, without its framework. */
const BASE = `
* { box-sizing: border-box; }
body { margin: 0; background: #ededed; color: #0a0a0a; font: 15px/1.5 system-ui, sans-serif; }
a { color: inherit; }
:focus-visible { outline: 2px solid #0a0a0a; outline-offset: 2px; }
.message { display: grid; place-content: center; justify-items: center; min-height: 100svh; padding: 24px; text-align: center; }
.message h1 { margin: 0; font-size: 20px; line-height: 1.3; }
.message p { margin: 6px 0 0; max-width: 60ch; color: #4d4d4d; overflow-wrap: anywhere; }`;

export const messagePage = (title: string, text: string): string =>
  `${HEAD}<title>${esc(title)}</title><style>${BASE}</style></head><body><main class="message"><h1>${esc(title)}</h1><p>${esc(text)}</p></main></body></html>`;

/** A phone, also held sideways, or a window that is as small as one. */
const SMALL = '(max-width: 600px), (max-height: 500px) and (pointer: coarse)';
const RIM = 12;

/** Simple line pictures for the buttons. */
const icon = (lines: string): string =>
  `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lines}</svg>`;
const SIZE_BUTTONS = [
  ['desktop', 'Desktop', icon('<rect x="1.5" y="2.5" width="13" height="9" rx="1.5"/><path d="M5.5 14h5"/>')],
  ['phone', 'Mobile', icon('<rect x="4.5" y="1.5" width="7" height="13" rx="1.8"/>')],
];

export function startPage(design: Design, version: string): string {
  const body = design.pages.length
    ? `<header>
  <button id="toggle" class="icon" type="button" aria-label="Page list" aria-controls="pages" aria-expanded="true" title="Page list (Ctrl+B)">${icon('<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M6 2.5v11"/>')}</button>
  <h1>${esc(design.name)}</h1>
  <p id="title"></p>
  <p id="note" role="status"></p>
  <fieldset id="sizes"><legend>Size</legend>
    ${SIZE_BUTTONS.map(([value, text, picture]) => `<label><input type="radio" name="size" value="${value}"><span>${picture}${text}</span></label>`).join('')}
  </fieldset>
  <button id="export" class="icon" type="button" aria-label="Export pictures" title="Export pictures">${icon('<path d="M8 2v8M4.8 7 8 10.2 11.2 7M2.5 11v1.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V11"/>')}</button>
  <a id="alone" class="icon" href="/" target="_blank" rel="noopener" aria-label="Open alone" title="Open alone">${icon('<path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M6.5 3.5h-3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3"/>')}</a>
  <button id="hide" class="icon" type="button" aria-label="Hide the toolbar" title="Hide the toolbar">${icon('<path d="m4 10 4-4 4 4"/>')}</button>
</header>
<button id="unhide" type="button" aria-label="Show the toolbar" title="Show the toolbar">${icon('<path d="m4 6 4 4 4-4"/>')}</button>
<nav aria-label="Pages"><ul id="pages"></ul></nav>
<main id="stage"><div id="screen"></div></main>
<dialog id="exporter" aria-labelledby="exporter-title"><form>
  <div class="top"><div><h2 id="exporter-title">Export pictures</h2>
  <p>Full-length PNGs, saved in <b>export</b>. Older ones are replaced.</p></div>
  <div id="all">${SIZE_BUTTONS.map(([value, text, picture]) => `<label><input type="checkbox" value="${value}:"><span>${picture}All ${text.toLowerCase()}</span></label>`).join('')}</div></div>
  <div id="choice"></div>
  <footer><button type="button" id="cancel">Cancel</button><button id="save"></button></footer>
</form></dialog>`
    : `<main class="message"><h1>No pages yet</h1><p>They appear here as soon as the first one is saved.</p></main>`;
  // "<" would end the script when a file name has "</script>" in it.
  const data = JSON.stringify({ pages: design.pages, sizes: SIZES, version, phoneLike: SMALL, rim: RIM }).replaceAll('<', '\\u003c');
  return `${HEAD}<title>${esc(design.name)}</title><style>${BASE}${design.pages.length ? STYLE : ''}</style></head><body>${body}<script>(${SCRIPT})(${data})</script></body></html>`;
}

const STYLE = `
body { display: grid; grid-template: 52px minmax(0, 1fr) / 216px minmax(0, 1fr); height: 100vh; }
body.no-list { grid-template-columns: 0 minmax(0, 1fr); }
body.no-bar { grid-template-rows: 0 minmax(0, 1fr); }
.no-list nav, .no-bar header { visibility: hidden; padding: 0; border: 0; }
#unhide { display: none; position: fixed; z-index: 1; top: 0; left: 50%; place-content: center; width: 48px; height: 24px; margin-left: -24px; padding: 0; border: 1px solid #d0d0d0; border-top: 0; border-radius: 0 0 8px 8px; background: #fff; color: #404040; cursor: pointer; }
#unhide:hover { background: #f0f0f0; color: #0a0a0a; }
.no-bar #unhide { display: grid; }
header { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: #fff; border-bottom: 1px solid #e5e5e5; font-size: 14px; }
header h1, #title, #note { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
header h1 { font-size: 14px; font-weight: 400; color: #636363; }
#title { font-weight: 500; }
#title::before { content: '/'; margin-right: 8px; color: #b5b5b5; font-weight: 400; }
#note { flex: 1; margin-left: 8px; color: #636363; font-size: 13px; }
.icon { display: grid; flex: none; place-content: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 8px; background: none; color: #404040; cursor: pointer; }
.icon:hover { background: #f0f0f0; color: #0a0a0a; }
fieldset { display: flex; margin: 0; padding: 3px; border: 0; border-radius: 10px; background: #f0f0f0; }
fieldset[hidden] { display: none; }
legend, input[type="radio"] { position: absolute; opacity: 0; pointer-events: none; }
#sizes span { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: 8px; color: #595959; font-weight: 500; cursor: pointer; }
#sizes label:hover span { color: #0a0a0a; }
#sizes input:checked + span { background: #fff; color: #0a0a0a; box-shadow: 0 1px 2px rgb(0 0 0 / 0.1); }
#sizes input:focus-visible + span { outline: 2px solid #0a0a0a; }
nav { overflow-y: auto; padding: 8px; background: #fafafa; border-right: 1px solid #e5e5e5; scrollbar-width: thin; }
nav ul { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
nav a { display: flex; flex-direction: column; gap: 6px; padding: 8px; border-radius: 8px; font-size: 14px; line-height: 1.35; text-decoration: none; overflow-wrap: anywhere; }
nav a:hover { background: #f0f0f0; }
nav a[aria-current] { background: #e8e8e8; font-weight: 500; }
nav a:focus-visible { outline-offset: -2px; }
nav ul ul { gap: 0; margin: 2px 0 6px 12px; padding-left: 4px; border-left: 1px solid #dcdcdc; }
nav ul ul a { padding: 5px 8px; font-size: 13px; color: #404040; }
.dot { display: inline-block; width: 8px; height: 8px; margin-left: 6px; border-radius: 50%; background: #1769d2; }
.picture { position: relative; order: -1; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; border: 1px solid #dcdcdc; border-radius: 6px; background: #dedede; }
.picture iframe { position: absolute; top: 0; left: 0; pointer-events: none; }
.picture .phone { top: 10px; left: 50%; margin-left: -37px; border-radius: 40px; }
.empty { display: grid; place-content: center; border: 1px dashed #8a8a8a; background: none; color: #595959; font-size: 12px; font-weight: 400; }
#stage { display: grid; justify-content: center; align-content: start; overflow: hidden; }
#stage:not(.desktop) { align-content: center; }
#stage .message { min-height: 0; }
#screen { overflow: hidden; }
.phone #screen { box-sizing: content-box; border: 0 solid #1c1c1c; }
iframe { display: block; border: 0; background: #fff; transform-origin: 0 0; }
dialog { width: min(692px, calc(100vw - 32px)); max-height: min(720px, calc(100vh - 32px)); padding: 0; border: 0; border-radius: 14px; overflow: hidden; background: #fff; color: inherit; box-shadow: 0 12px 32px rgb(0 0 0 / 0.16); font-size: 14px; }
dialog::backdrop { background: rgb(0 0 0 / 0.4); }
dialog form { display: flex; flex-direction: column; max-height: inherit; }
dialog h2 { margin: 0; font-size: 17px; line-height: 1.3; }
dialog p { margin: 4px 0 0; color: #595959; }
dialog .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 24px 16px; }
#all { display: flex; gap: 6px; }
#all label, .shot { position: relative; cursor: pointer; }
#all input, .shot input { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
#all span { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 8px; background: #f0f0f0; color: #404040; font-weight: 500; }
#all label:hover span { background: #e6e6e6; }
#all input:checked + span { background: #0a0a0a; color: #fff; }
#all input:focus-visible + span { outline: 2px solid #0a0a0a; outline-offset: 2px; }
#choice { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--card), 1fr)); gap: 24px 20px; min-height: 0; padding: 20px 24px 24px; overflow-y: auto; border-block: 1px solid #e5e5e5; background: #f5f5f5; }
#choice fieldset { display: grid; align-content: start; gap: 10px; min-width: 0; padding: 0; border-radius: 0; background: none; }
#choice legend { position: static; float: left; order: 1; padding: 0; opacity: 1; font-weight: 500; line-height: 1.35; overflow-wrap: anywhere; }
.shots { display: flex; gap: 10px; }
.shot { flex: none; height: 140px; border-radius: 8px; box-shadow: 0 0 0 1px #d9d9d9; }
.shot.desktop { width: 224px; }
.shot.phone { width: 65px; }
.shot:hover { box-shadow: 0 0 0 1px #8a8a8a; }
.shot:has(:checked) { box-shadow: 0 0 0 2px #f5f5f5, 0 0 0 4px #0a0a0a; }
.shot:has(:focus-visible) { outline: 2px solid #1769d2; outline-offset: 5px; }
.shot .view { position: absolute; inset: 0; overflow: hidden; border-radius: 8px; background: #fff; }
.shot svg { position: absolute; right: 6px; bottom: 6px; width: 22px; height: 22px; padding: 4px; border-radius: 50%; background: #0a0a0a; color: #fff; box-shadow: 0 0 0 2px #fff; opacity: 0; transform: scale(0.6); transition: opacity 120ms, transform 120ms; }
.shot :checked ~ svg { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) { .shot svg { transition: none; } .toast { animation: none; } }
#choice[inert] { opacity: 0.5; }
.toast { position: fixed; inset: auto 20px 20px auto; display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; width: min(320px, calc(100vw - 40px)); margin: 0; padding: 14px 10px 14px 14px; border: 1px solid #dcdcdc; border-radius: 12px; background: #fff; color: #0a0a0a; box-shadow: 0 8px 28px rgb(0 0 0 / 0.18); font-size: 14px; line-height: 1.4; animation: rise 180ms ease-out; }
@keyframes rise { from { opacity: 0; transform: translateY(12px); } }
.toast > svg { width: 20px; height: 20px; padding: 3px; border-radius: 50%; background: #187a3f; color: #fff; }
.toast.error > svg { background: #b3261e; }
.toast b { font-weight: 600; }
.toast p { grid-column: 2; margin: 0; color: #595959; overflow-wrap: anywhere; }
.toast .copy { grid-column: 2; justify-self: start; margin-top: 10px; height: 30px; padding: 0 12px; border: 1px solid #d6d6d6; border-radius: 8px; background: #fff; color: inherit; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
.toast .copy:hover { background: #f0f0f0; }
dialog footer { display: flex; justify-content: flex-end; gap: 8px; padding: 14px 24px; }
dialog footer button { height: 36px; padding: 0 16px; border: 1px solid #d6d6d6; border-radius: 8px; background: #fff; color: inherit; font: inherit; font-weight: 500; cursor: pointer; }
dialog footer button:hover { background: #f0f0f0; }
#save { border-color: #0a0a0a; background: #0a0a0a; color: #fff; }
#save:hover { background: #333; }
#save:disabled { border-color: #e5e5e5; background: #e5e5e5; color: #595959; cursor: default; }
@media (max-width: 900px) {
  body { grid-template-columns: 148px minmax(0, 1fr); }
  .picture { display: none; }
  .empty { display: block; order: 0; aspect-ratio: auto; border: 0; }
  nav a { gap: 0; }
}
@media ${SMALL} {
  body { display: block; height: auto; background: #fff; }
  header { height: 60px; border: 0; }
  header { padding: 0 18px; }
  header h1 { color: inherit; font-size: 20px; font-weight: 600; }
  #title, #note, fieldset, .icon, #unhide, #stage { display: none; }
  nav { padding: 0 18px 24px; border: 0; background: none; }
  nav ul { gap: 0; }
  nav a { padding: 14px 0; border-top: 1px solid #d6d6d6; border-radius: 0; font-size: 17px; }
}`;

// Plain JavaScript as text: a function of this file would be changed by the compiler before it reaches the browser.
const SCRIPT = String.raw`({ pages, sizes, version, phoneLike, rim }) => {
  const $ = (id) => document.getElementById(id);
  const make = (tag, props, ...children) => {
    const element = Object.assign(document.createElement(tag), props);
    element.append(...children);
    return element;
  };
  const read = async (name) => (await fetch('/_ds/' + name)).text();
  const address = (p) => '/' + p.file.split('/').map(encodeURIComponent).join('/');
  const query = new URLSearchParams(location.search);
  const isSmall = matchMedia(phoneLike);
  let shown = JSON.stringify(pages);

  // A changed page loads again itself in its frame. Here the list and the marks follow.
  setInterval(async () => {
    if (document.hidden) return;
    try {
      const now = await read('version');
      if (now === version) return;
      const [start, count] = version.split('-');
      version = now;
      if (now.split('-')[0] !== start) return location.reload();
      const text = await read('pages');
      if (isSmall.matches || !pages.length || !text.startsWith('[{')) {
        if (text !== shown) location.reload();
        return;
      }
      const files = Object.entries(JSON.parse(await read('changes'))).filter(([, at]) => at > count).map(([file]) => file);
      if (text !== shown) newList(text);
      if (files.length) mark(files);
    } catch { /* the live view was closed */ }
  }, 1000);
  if (!pages.length) return;

  isSmall.addEventListener('change', () => location.reload());
  let page = pages.find((p) => p.file === query.get('page'));
  if (isSmall.matches) {
    // On a phone the page stands alone: no bar and no rim.
    page ??= pages.length === 1 ? pages[0] : undefined;
    if (page) location.replace(address(page));
    else list();
    return;
  }
  page ??= pages[0];
  /** What the person chose. A page with one size does not change it. */
  let chosen = query.get('size');
  const size = () => (page.sizes.includes(chosen) ? chosen : page.sizes[0]);
  const stage = $('stage'), screen = $('screen');
  const marked = new Set();
  let frame, state = '';

  function named(p, s) {
    return p.file + (s ? '#' + s : '');
  }
  function list() {
    const focused = document.activeElement?.closest('#pages a')?.title;
    const open = (link, p, s) => {
      if (!isSmall.matches) link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        page = p;
        state = s;
        show();
      });
      return link;
    };
    $('pages').replaceChildren(...pages.map((p) => {
      const link = make('a', { href: address(p), title: p.file }, make('span', { className: 'title', textContent: p.title }), ' ');
      if (!p.exists) link.append(make('span', { className: 'picture empty', textContent: 'Not designed yet' }));
      else if (!isSmall.matches) link.append(picture(p));
      const item = make('li', {}, open(link, p, ''));
      if (p.states.length) item.append(make('ul', {}, ...p.states.map((s) => make('li', {}, open(make('a', { href: address(p) + '#' + s, title: named(p, s), textContent: s[0].toUpperCase() + s.slice(1).replaceAll('-', ' ') }), p, s)))));
      return item;
    }));
    if (focused) link(focused)?.focus();
  }
  function link(file) {
    return [...$('pages').querySelectorAll('a')].find((a) => a.title === file);
  }

  /** The page itself, small. It loads when it comes into view. */
  function small(p, size, wide) {
    const { width, height } = sizes[size];
    const frame = make('iframe', { name: 'ds-small', className: size, loading: 'lazy', inert: true, tabIndex: -1 });
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.style.cssText = 'width: ' + width + 'px; height: ' + height + 'px; transform: scale(' + wide / width + ')';
    frame.src = address(p);
    return frame;
  }
  function picture(p) {
    const frame = small(p, p.sizes[0], p.sizes[0] === 'phone' ? 74 : 184);
    const box = make('span', { className: 'picture' }, frame);
    box.setAttribute('aria-hidden', 'true');
    return box;
  }

  function newList(text) {
    const key = () => JSON.stringify([page.file, page.sizes, page.exists]);
    const before = key(), file = page.file;
    shown = text;
    pages = JSON.parse(text);
    page = pages.find((p) => p.file === file) ?? pages[0];
    if (!page.states.includes(state)) state = '';
    list();
    if (key() === before) bar();
    else show();
  }

  function mark(files) {
    const own = pages.filter((p) => p.exists && files.includes(p.file));
    const others = files.filter((file) => !pages.some((p) => p.file === file));
    for (const p of own) marked.add(p.file);
    // Any page can use another file, for example the shared colors.
    for (const p of others.length ? pages.filter((p) => p.exists) : own) link(p.file).querySelector('.picture').replaceWith(picture(p));
    const names = [...own.map((p) => p.title), ...others.map((file) => file.split('/').pop())];
    if (!names.length) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    $('note').textContent = (names.length > 2 ? names.length + ' files' : names.join(' and ')) + ' changed at ' + time;
    dots();
    // The page in view has been seen by then.
    setTimeout(() => { marked.delete(page.file); dots(); }, 10000);
  }
  function dots() {
    for (const p of pages) {
      const title = link(p.file).querySelector('.title');
      title.querySelector('.dot')?.remove();
      if (!marked.has(p.file)) continue;
      const dot = make('span', { className: 'dot' });
      dot.setAttribute('role', 'img');
      dot.setAttribute('aria-label', 'changed');
      title.append(dot);
    }
  }

  function fit() {
    if (!frame) return;
    const phone = size() === 'phone', edge = phone ? rim : 0;
    const { height } = sizes[size()];
    // A window that is wider than the desktop size shows the page at its own width, like a browser.
    const width = phone ? sizes.phone.width : Math.max(sizes.desktop.width, stage.clientWidth);
    const scale = Math.min(1, stage.clientWidth / (width + 2 * edge), phone ? (stage.clientHeight - 48) / (height + 2 * edge) : 1);
    const high = phone ? height : stage.clientHeight / scale;
    frame.style.cssText = 'width: ' + width + 'px; height: ' + high + 'px; transform: scale(' + scale + ')';
    // The rim is not scaled with the page, else its edges come out uneven. 0.01: 851.9999 is 852.
    screen.style.cssText = 'width: ' + Math.floor(width * scale + 0.01) + 'px; height: ' + Math.floor(high * scale + 0.01) + 'px;'
      + (phone ? 'border-width: ' + Math.round(edge * scale) + 'px; border-radius: ' + Math.round(52 * scale) + 'px' : '');
  }

  function bar() {
    marked.delete(page.file);
    dots();
    for (const a of $('pages').querySelectorAll('a')) a.removeAttribute('aria-current');
    const current = link(named(page, state));
    current.setAttribute('aria-current', 'page');
    current.scrollIntoView({ block: 'nearest' });
    $('title').textContent = page.title;
    $('sizes').hidden = page.sizes.length < 2 || !page.exists;
    for (const input of document.querySelectorAll('[name="size"]')) input.checked = input.value === size();
    $('alone').href = address(page) + (state && '#' + state);
    query.set('page', page.file);
    query.set('size', size());
    history.replaceState(null, '', '?' + String(query).replaceAll('%2F', '/'));
  }

  function show() {
    bar();
    stage.className = page.exists ? size() : '';
    if (!page.exists) {
      frame = undefined;
      screen.style.cssText = '';
      screen.replaceChildren(make('div', { className: 'message' }, make('h1', { textContent: page.title + ' is not designed yet' }), make('p', { textContent: 'It appears here as soon as it is saved.' })));
      return;
    }
    frame = make('iframe', { name: 'ds-' + size(), title: page.title });
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals');
    frame.src = address(page) + (state && '#' + state);
    frame.addEventListener('load', follow);
    screen.replaceChildren(frame);
    fit();
  }

  /** A link in the design opened another page: the list follows. */
  function follow() {
    let path;
    try { path = frame.contentWindow.location.pathname; } catch { return; }
    const next = pages.find((p) => address(p) === path);
    if (!next || next === page) return;
    const before = size();
    page = next;
    state = '';
    if (size() !== before || !page.exists) show();
    else bar();
  }

  /** The page list ("list") and the toolbar ("bar"). The address keeps what is hidden. */
  function hide(part, hidden) {
    document.body.classList.toggle('no-' + part, hidden);
    if (hidden) query.set(part, 'hidden');
    else query.delete(part);
    $('toggle').setAttribute('aria-expanded', String(!query.has('list')));
    bar();
  }
  const flip = () => hide('list', !query.has('list'));
  $('toggle').addEventListener('click', flip);
  $('hide').addEventListener('click', () => { hide('bar', true); $('unhide').focus({ focusVisible: false }); });
  $('unhide').addEventListener('click', () => { hide('bar', false); $('hide').focus({ focusVisible: false }); });
  addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'b') return;
    event.preventDefault();
    flip();
  });
  $('sizes').addEventListener('change', (event) => {
    chosen = event.target.value;
    show();
  });
  $('alone').addEventListener('click', () => {
    try { $('alone').href = frame.contentWindow.location.href; } catch { $('alone').href = address(page); }
  });

  const exporter = $('exporter'), choice = $('choice'), save = $('save');
  const alls = [...$('all').querySelectorAll('input')];
  const ticks = (way = '') => [...choice.querySelectorAll('input')].filter((tick) => tick.value.startsWith(way));
  const plural = (n) => n + (n === 1 ? ' picture' : ' pictures');
  let running;

  /** One at a time. A mistake stays until it is closed. */
  function toast(text, path) {
    document.querySelector('.toast')?.remove();
    const box = make('div', { className: 'toast' + (path ? '' : ' error'), popover: 'manual' });
    box.setAttribute('role', path ? 'status' : 'alert');
    box.innerHTML = path ? '${icon('<path d="m3 8.5 3.2 3.2L13 4.8"/>')}' : '${icon('<path d="M8 3v6M8 12.5v.1"/>')}';
    const close = make('button', { className: 'icon', type: 'button', title: 'Close' });
    close.setAttribute('aria-label', 'Close message');
    close.innerHTML = '${icon('<path d="m4 4 8 8M12 4l-8 8"/>')}';
    close.addEventListener('click', () => box.remove());
    box.append(make('b', { textContent: path ? 'Export complete' : 'Export failed' }), close, make('p', { textContent: text }));
    if (path) {
      const copy = make('button', { className: 'copy', type: 'button', textContent: 'Copy path' });
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(path); copy.textContent = 'Copied'; } catch { prompt('Copy the path:', path); }
      });
      box.append(copy);
      const leave = () => (box.matches(':hover, :focus-within') ? setTimeout(leave, 2000) : box.remove());
      setTimeout(leave, 8000);
    }
    // An open window makes everything outside of it unusable. A popover stands above both.
    (exporter.open ? exporter : document.body).append(box);
    box.showPopover();
  }

  function count() {
    const n = ticks().filter((tick) => tick.checked).length;
    save.disabled = !n || Boolean(running);
    choice.inert = $('all').inert = Boolean(running);
    save.textContent = running ? 'Taking ' + plural(n) + '…' : 'Export ' + (n ? plural(n) : '');
    for (const all of alls) all.checked = ticks(all.value).every((tick) => tick.checked);
  }
  $('export').addEventListener('click', () => {
    document.querySelector('.toast')?.remove();
    const ready = pages.filter((p) => p.exists);
    const shot = (p, way) => {
      const input = make('input', { type: 'checkbox', value: way + ':' + p.file, checked: p === page && way === size() });
      input.setAttribute('aria-label', way === 'phone' ? 'Mobile' : 'Desktop');
      const view = make('span', { className: 'view' }, small(p, way, way === 'phone' ? 65 : 224));
      view.setAttribute('aria-hidden', 'true');
      const label = make('label', { className: 'shot ' + way }, input, view);
      label.insertAdjacentHTML('beforeend', '${icon('<path d="m3 8.5 3.2 3.2L13 4.8"/>')}');
      return label;
    };
    choice.replaceChildren(...ready.map((p) => make('fieldset', {}, make('legend', { textContent: p.title }), make('div', { className: 'shots' }, ...p.sizes.map((way) => shot(p, way))))));
    for (const all of alls) all.parentElement.hidden = !ticks(all.value).length;
    choice.style.setProperty('--card', ready.some((p) => p.sizes.includes('desktop')) ? '299px' : '92px');
    count();
    exporter.showModal();
    choice.querySelector(":checked")?.closest("fieldset").scrollIntoView({ block: "center" });
  });
  $('all').addEventListener('change', ({ target }) => {
    for (const tick of ticks(target.value)) tick.checked = target.checked;
    count();
  });
  choice.addEventListener('change', () => {
    count();
  });
  $('cancel').addEventListener('click', () => exporter.close());
  exporter.addEventListener('close', () => {
    running?.abort();
    choice.replaceChildren(); // the small pages would go on running
  });
  exporter.querySelector('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (running) return;
    const own = running = new AbortController();
    count();
    try {
      const wanted = new URLSearchParams(ticks().filter((tick) => tick.checked).map((tick) => ['picture', tick.value]));
      const answer = await fetch('/_ds/export?' + wanted, { signal: own.signal });
      if (!answer.ok) throw new Error(await answer.text());
      const { folder, files } = await answer.json();
      exporter.close();
      toast(plural(files.length) + ' saved.', folder);
    } catch (err) {
      if (!own.signal.aborted) toast(err instanceof TypeError ? 'The live view was closed.' : err.message);
    } finally {
      running = undefined;
      count();
    }
  });

  new ResizeObserver(fit).observe(stage);
  list();
  for (const part of ['list', 'bar']) hide(part, query.get(part) === 'hidden');
  show();
}`;
