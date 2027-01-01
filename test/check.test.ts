import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, before, type TestContext } from 'node:test';
import type { Browser } from 'playwright';
import { checkAnswer, checkDesign, linkProblem, pictureNames, type CheckResult } from '../src/check.js';
import { filesIn, statesOf } from '../src/design.js';
import { startServer } from '../src/server.js';
import { visitAll, type Visit, type VisitResult } from '../src/visit.js';
import { designFolder, html, openBrowser } from './helpers.js';

// ---- Without a browser

const FINE: VisitResult = { errors: [], hints: [], links: [], anchors: [], artwork: [], loaded: ['tokens.css'], screen: Buffer.from('s'), full: Buffer.from('f'), parts: [Buffer.from('1'), Buffer.from('2')] };
const fixed = (change: (visit: Visit) => Partial<VisitResult> = () => ({}), seen: Visit[] = []) => async (visits: Visit[]) => {
  seen.push(...visits);
  return visits.map((v) => ({ ...FINE, ...(v.pictures === 'none' && { screen: undefined, full: undefined }), ...(v.pictures !== 'full' && { full: undefined, parts: [] }), ...change(v) }));
};
const plan = (pages: object[], more = {}) => JSON.stringify({ version: 1, ...more, pages });
const texts = (r: CheckResult) => r.problems.map((p) => `${p.page ?? ''}: ${p.text}`);

test('links: which ones are a problem', () => {
  const at = { page: 'T2/home.html', anchors: ['prices', 'über'], states: ['menu-open'], planned: new Set(['T1/home.html', 'T2/home.html', 'T3/set up.html']), exists: (rel: string) => ['T1/home.html', 'T1/old.html', 'T2/assets/a.png'].includes(rel) };
  const check = (href: string, leaves = false) => linkProblem({ text: 'X', href, leaves }, at);
  for (const href of ['#prices', '#menu-open', '#top', '#%C3%BCber', 'home.html', 'home.html#prices', '../T1/home.html', '../T1/home.html?a=1#b', '../T3/set%20up.html', '../T3/set up.html', '/T1/home.html', 'assets/a.png', 'mailto:a@b.c', 'tel:+1', 'TEL:1']) assert.equal(check(href), undefined, href);
  for (const href of ['', '#', ' # ', 'javascript:void(0)']) assert.match(check(href)!, /has no target/, href);
  for (const href of ['https://x.com', '//x.com/a']) assert.match(check(href)!, /another site/, href);
  for (const href of ['#missing', 'about.html', '../../plan.md', '../T1/old.html', '/', '../T1/', '../T1/Home.html', 'http://[']) assert.ok(check(href), href);
  assert.equal(check('https://x.com', true), undefined);
  assert.equal(check('#', true), undefined);
});

test('states: read from the page', () => {
  assert.deepEqual(statesOf('<meta name="design-states" content="menu-open  form-error menu-open <x>">'), ['menu-open', 'form-error']);
  assert.deepEqual(statesOf("<meta content='a' name='design-states'>"), ['a']);
  assert.deepEqual(statesOf('<p>none</p>'), []);
});

test('check: rules about files', async (t) => {
  const run = async (files: Record<string, string>, loaded = ['T1/tokens.css']) => texts(await checkDesign(designFolder(t, files), { visit: fixed(() => ({ loaded })) }));
  const pages = [{ file: 'T1/home.html' }, { file: 'T2/later.html' }];
  assert.deepEqual(await run({ 'design.json': plan([pages[0]], { styles: 'T1' }), 'T1/home.html': html(''), 'T1/tokens.css': '' }), []);
  assert.deepEqual(await run({ 'design.json': plan(pages), 'T1/home.html': html(''), 'T1/tokens.css': '', 'extra.html': '' }), ['extra.html: is not in the plan', 'T2/later.html: is missing']);
  assert.deepEqual(await run({ 'home.html': html('') }), [': tokens.css is missing']);
  assert.deepEqual(await run({ 'home.html': html(''), 'a/tokens.css': '', 'b/tokens.css': '' }), [': there must be one tokens.css, and there are 2: a/tokens.css, b/tokens.css']);
  assert.deepEqual(await run({ 'home.html': '<p>x', 'T1/tokens.css': '' }, []), ['home.html: has no viewport line', 'home.html: does not load T1/tokens.css']);
  assert.deepEqual(await run({}), [': the folder has no page yet']);
  // A first idea needs none of this.
  assert.deepEqual(await run({ 'design.json': plan([{ file: 'A.html', rough: true }]), 'A.html': '<p>x' }, []), []);
});

test('check: each page is visited in its sizes, at 360 px, and once for each state and size', async (t) => {
  const seen: Visit[] = [];
  const folder = designFolder(t, {
    'design.json': plan([{ file: 'home.html' }, { file: 'A.html', sizes: ['phone', 'desktop'], rough: true }]),
    'home.html': '<meta name="design-states" content="menu-open">' + html(''),
    'A.html': html(''),
    'tokens.css': '',
  });
  await checkDesign(folder, { visit: fixed((v) => (v.url.includes('#') ? { screen: Buffer.from('open') } : {}), seen) });
  assert.deepEqual(
    seen.map((v) => [new URL(v.url).pathname + new URL(v.url).hash, v.width, v.phone, v.pictures, v.motion]),
    [
      ['/home.html', 1440, false, 'full', false],
      ['/home.html', 390, true, 'full', false],
      ['/home.html', 360, true, 'none', true],
      ['/home.html#menu-open', 1440, false, 'screen', false],
      ['/home.html#menu-open', 390, true, 'screen', false],
      ['/A.html', 390, true, 'screen', false],
    ],
  );
});

test('check: a state that looks the same is a problem, and the same mistake is listed once', async (t) => {
  const folder = designFolder(t, { 'home.html': '<meta name="design-states" content="menu-open">' + html(''), 'tokens.css': '' });
  const result = await checkDesign(folder, { visit: fixed((v) => ({ errors: ['script error: x'], ...(v.url.includes('#') && v.phone && { screen: Buffer.from('open') }) })) });
  assert.deepEqual(result.problems, [
    { page: 'home.html', size: 'desktop', text: 'script error: x' },
    { page: 'home.html', size: 'desktop', state: 'menu-open', text: 'looks the same as the page without it' },
  ]);
  const answer = checkAnswer(result);
  assert.equal(answer.code, 1);
  assert.match(answer.text, /- home\.html#menu-open \[desktop\]: looks the same/);
});

test('check: at most 12 hints for a page, and they are not problems', async (t) => {
  const folder = designFolder(t, { 'home.html': html(''), 'tokens.css': '' });
  const result = await checkDesign(folder, { visit: fixed((v) => ({ hints: Array.from({ length: 20 }, (_, i) => `${v.width} ${i}`) })) });
  assert.equal(result.hints.length, 13);
  assert.match(result.hints[12].text, /^48 more hints are left out: /);
  assert.equal(result.ok, true);
  assert.equal(checkAnswer(result).code, 0);
});

test('check: many hints of one kind do not hide the others', async (t) => {
  const folder = designFolder(t, { 'home.html': html(''), 'tokens.css': '' });
  const weak = Array.from({ length: 14 }, (_, i) => `low contrast 1.9:1: "Text ${i}" in p`);
  const hintsOf = async (phone: string[]) => (await checkDesign(folder, { visit: fixed((v) => ({ hints: v.pictures !== 'full' ? [] : v.phone ? phone : weak })) })).hints;
  const hints = await hintsOf([...weak, 'small to touch, 20 x 20 px: button']);
  assert.ok(hints.some((h) => h.size === 'phone' && h.text.startsWith('small to touch')));
  assert.deepEqual(hints.at(-1), { page: 'home.html', text: '3 more hints are left out: 3 x low contrast' });
  // The same ones in both sizes count once.
  assert.equal((await checkDesign(folder, { visit: fixed(() => ({ hints: weak.slice(0, 12) })) })).hints.length, 12);
});

test('check: pictures go to .check, or only to the named folders', async (t) => {
  const folder = designFolder(t, { 'T1/home.html': html(''), 'tokens.css': '' });
  const design = () => filesIn(folder, /./).sort();
  const before = design();
  fs.mkdirSync(path.join(folder, '.check'));
  await assert.rejects(checkDesign(folder, { visit: fixed() }), /is not from this tool/);
  fs.rmdirSync(path.join(folder, '.check'));

  const own = await checkDesign(folder, { visit: fixed() });
  assert.deepEqual(own.pictures.map((p) => [path.relative(folder, p.path), p.size, p.part]), [
    [path.join('.check', 'T1-home-desktop-1.png'), 'desktop', 1],
    [path.join('.check', 'T1-home-desktop-2.png'), 'desktop', 2],
    [path.join('.check', 'T1-home-phone-1.png'), 'phone', 1],
    [path.join('.check', 'T1-home-phone-2.png'), 'phone', 2],
  ]);
  assert.equal(fs.readFileSync(path.join(folder, '.check', '.gitignore'), 'utf8'), '*\n');
  fs.writeFileSync(path.join(folder, '.check', 'old.png'), '');
  await checkDesign(folder, { visit: fixed() });
  assert.equal(fs.existsSync(path.join(folder, '.check', 'old.png')), false);

  fs.rmSync(path.join(folder, '.check'), { recursive: true });
  const out = path.join(folder, '..', 'out');
  const full = await checkDesign(folder, { visit: fixed(), pictures: out });
  assert.deepEqual(full.pictures.map((p) => p.path), [path.join(out, 'T1-home-desktop.png'), path.join(out, 'T1-home-phone.png')]);
  assert.equal(fs.existsSync(path.join(folder, '.check')), false);
  assert.deepEqual(design(), before);
});

test('check: only one page, and an unknown one is refused', async (t) => {
  const folder = designFolder(t, { 'design.json': plan([{ file: 'T1/a.html' }, { file: 'T1/b.html' }]), 'T1/a.html': html(''), 'tokens.css': '' });
  const result = await checkDesign(folder, { visit: fixed(), pages: ['.\\T1\\a.html'.replace('.\\', './')] });
  assert.equal(result.ok, true); // the missing T1/b.html was not asked for
  assert.deepEqual([...new Set(result.pictures.map((p) => p.page))], ['T1/a.html']);
  await assert.rejects(checkDesign(folder, { visit: fixed(), pages: ['c.html'] }), /Pages: T1\/a\.html, T1\/b\.html/);
});

test('check: two pages never write the same picture', () => {
  const pages = ['T1/a-b.html', 'T1-a/b.html', 't1/A-B.html', 'über uns.html'].map((file) => ({ file, title: '', sizes: [], rough: false, exists: true, states: [] }));
  assert.deepEqual([...pictureNames({ pages }).values()], ['T1-a-b', 'T1-a-b~2', 't1-A-B~3', 'über-uns']);
});

// ---- With a browser

let browser: Browser | undefined;
before(async () => { browser = await openBrowser(); });
after(() => browser?.close());

async function visit(t: TestContext, body: string, more: Partial<Visit> = {}, files: Record<string, string> = {}): Promise<VisitResult | undefined> {
  if (!browser) return void t.skip('no browser');
  const server = await startServer(designFolder(t, { 'a.html': html(body), ...files }), { reload: false });
  t.after(() => server.close());
  return (await visitAll(browser, [{ url: `${server.address}a.html`, width: 1440, height: 900, phone: false, pictures: 'full', motion: false, ...more }]))[0];
}
const PHONE = { width: 390, height: 844, phone: true };
const pngSize = (b: Buffer) => [b.readUInt32BE(16), b.readUInt32BE(20)];
const GOOD = '<style>*{margin:0} body{font:16px/1.5 sans-serif;color:#111;background:#fff} a,button{display:inline-block;min-height:48px;min-width:48px}</style>';

async function pixel(png: Buffer, x: number, y: number): Promise<number[]> {
  const page = await browser!.newPage();
  try {
    return await page.evaluate(async ([data, px, py]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const pen = canvas.getContext('2d')!;
      pen.drawImage(image, -px, -py);
      return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
    }, [png.toString('base64'), x, y] as const);
  } finally {
    await page.close();
  }
}

test('page: a good page has no findings, and pictures of the right size', async (t) => {
  const r = await visit(t, `${GOOD}<h1 id="top-title">Hello</h1><p>Text with a <a href="#x" style="all:revert">link</a> in it.</p><button>Go</button><div style="height:4000px"></div><style>body{height:4000px;overflow-y:clip}</style>`);
  if (!r) return;
  assert.deepEqual([r.errors, r.hints], [[], []]);
  assert.deepEqual(r.links, [{ text: 'link', href: '#x', leaves: false }]);
  assert.ok(r.anchors.includes('top-title'));
  const [, height] = pngSize(r.full!);
  assert.equal(pngSize(r.full!)[0], 1440);
  assert.equal(r.parts.map((p) => pngSize(p)[1]).reduce((a, b) => a + b), height);
  assert.ok(r.parts.slice(0, -1).every((p) => pngSize(p)[1] === 1800));
  assert.deepEqual(pngSize(r.screen!), [1440, 900]);
});

test('page: script errors, missing files and other sites are found', async (t) => {
  const r = await visit(t, `${GOOD}<p>x</p><img src="none.png"><script src="https://example.com/a.js"></script><script>fetch('https://example.com/b').catch(() => {}); console.error('own message'); setTimeout(() => { throw new Error('broken') })</script>`);
  if (!r) return;
  const all = r.errors.join('\n');
  assert.match(all, /script error: broken/);
  assert.match(all, /script error: own message/);
  assert.match(all, /none\.png could not be loaded/);
  assert.match(all, /request to another site: https:\/\/example\.com\/a\.js/);
  assert.match(all, /request to another site: https:\/\/example\.com\/b/);
});

test('page: a page that sends the window to another site is found', async (t) => {
  const r = await visit(t, `${GOOD}<p>x</p><script>setTimeout(() => { location.href = 'https://example.com/' })</script>`);
  if (r) assert.match(r.errors.join('\n'), /request to another site: https:\/\/example\.com\//);
});

test('page: an empty page is found, and a page with only a picture is not empty', async (t) => {
  const empty = await visit(t, '<div></div>');
  if (!empty) return;
  assert.deepEqual(empty.errors, ['the page is empty']);
  assert.deepEqual((await visit(t, '<svg width="50" height="50"><rect width="50" height="50"/></svg>'))!.errors, []);
});

test('page: too wide at 360 px names the element, and a scroll area is fine', async (t) => {
  const small = { ...PHONE, width: 360, pictures: 'none' as const, motion: true };
  const r = await visit(t, `${GOOD}<div class="cards"><article style="width:412px">wide<b>x</b></article></div>`, small);
  if (!r) return;
  assert.deepEqual(r.errors, ['412 px wide. Too wide: .cards > article']);
  assert.match((await visit(t, `${GOOD}<p class="word">${'x'.repeat(90)}</p>`, small))!.errors[0], /Too wide: \.word/);
  assert.deepEqual((await visit(t, `${GOOD}<div style="overflow-x:auto"><p style="width:900px">x</p></div>`, small))!.errors, []);
});

test('page: content that appears while scrolling is in the picture', async (t) => {
  const r = await visit(t, `${GOOD}<p>x</p><div style="height:2500px"></div><div id="late" style="height:200px;background:#000;opacity:0"></div><script>new IntersectionObserver(([e]) => { if (e.isIntersecting) e.target.style.opacity = 1 }).observe(document.getElementById('late'))</script>`);
  if (!r) return;
  assert.deepEqual(await pixel(r.full!, 100, pngSize(r.full!)[1] - 100), [0, 0, 0]);
});

const ROWS = (height: number) => `<div style="height:${height}px"></div><div style="height:100px;background:#000"></div>`;
const SHELL = '<style>body{display:flex;flex-direction:column;height:100dvh} main{flex:1;min-height:0;overflow-y:auto}</style>';

test('page: an app screen that scrolls in a box is completely in the picture', async (t) => {
  const r = await visit(t, `${GOOD}${SHELL}<header style="height:60px">Top</header><main>${ROWS(3000)}</main><nav style="height:80px;background:#f00"></nav>`, PHONE);
  if (!r) return;
  assert.deepEqual(pngSize(r.full!), [390, 60 + 3100 + 80]);
  assert.deepEqual(await pixel(r.full!, 100, 60 + 3050), [0, 0, 0]);
  assert.deepEqual(await pixel(r.full!, 100, 60 + 3100 + 40), [255, 0, 0]);
  assert.deepEqual(pngSize(r.screen!), [390, 844]);
  assert.deepEqual(r.hints, []);
});

test('page: a box that cannot be shown completely is named', async (t) => {
  const box = await visit(t, `${GOOD}<div class="log" style="height:200px;overflow-y:auto">${ROWS(900)}</div>`, PHONE);
  if (!box) return;
  assert.deepEqual(pngSize(box.full!), [390, 844]);
  assert.deepEqual(box.hints, ['not fully in the picture: .log scrolls inside of the page and hides 800 px']);
  // The parts of a long page keep their height.
  const long = (await visit(t, `${GOOD}<div style="height:100vh"></div><div id="side" style="height:100vh;overflow-y:auto">${ROWS(2000)}</div>`, PHONE))!;
  assert.deepEqual(pngSize(long.full!), [390, 1688]);
  assert.match(long.hints.join(), /^not fully in the picture: #side .* hides 1256 px$/);
  const list = (await visit(t, `${GOOD}${SHELL}<main>${ROWS(30_000)}</main>`, PHONE))!;
  assert.equal(pngSize(list.full!)[1], 20_000);
  assert.match(list.hints.join(), /^not fully in the picture: main .* hides 10100 px$/);
});

test('page: a file name with a wrong % is reported as missing', async (t) => {
  const r = await visit(t, `${GOOD}<p>x</p><img src="50%.png" alt="">`);
  if (!r) return;
  assert.match(r.errors.join(), /^50%\.png could not be loaded: it is missing/);
});

test('page: an endless script ends with a finding', { timeout: 30_000 }, async (t) => {
  process.env.DS_DESIGNER_PAGE_TIMEOUT_MS = '2000';
  t.after(() => delete process.env.DS_DESIGNER_PAGE_TIMEOUT_MS);
  // Its own browser: the hanging page would slow down the others.
  const own = await openBrowser();
  if (!own) return t.skip('no browser');
  t.after(() => own.close());
  const server = await startServer(designFolder(t, { 'a.html': html('<p>x</p><script>for (;;) {}</script>'), 'b.html': html(`<p>x</p><script>addEventListener('load', () => setTimeout(() => { for (;;) {} }, 100))</script>`) }), { reload: false });
  t.after(() => server.close());
  const results = await visitAll(own, ['a', 'b'].map((n) => ({ url: `${server.address}${n}.html`, width: 1440, height: 900, phone: false, pictures: 'full', motion: false })));
  for (const r of results) assert.deepEqual(r.errors, ['the page did not finish loading']);
});

test('page: 30,000 px height gives a picture of 20,000 px and a hint', async (t) => {
  const r = await visit(t, `${GOOD}<p>x</p><div style="height:30000px"></div>`);
  if (!r) return;
  assert.equal(pngSize(r.full!)[1], 20_000);
  assert.match(r.hints.join(), /The pictures end at 20000 px/);
});

test('page: hints for cut-off text, contrast, small buttons and uneven gaps', async (t) => {
  const r = await visit(t, `${GOOD}<div class="cut" style="width:80px;overflow:hidden;white-space:nowrap">A text that is much too long</div>
    <p class="pale" style="color:#bbb">Pale text</p>
    <button class="tiny" style="min-height:0;min-width:0;width:30px;height:30px;padding:0">x</button>
    <div class="list"><i style="display:block;height:50px;margin-bottom:16px"></i><i style="display:block;height:50px;margin-bottom:16px"></i><i style="display:block;height:50px;margin-bottom:40px"></i><i style="display:block;height:50px"></i></div>`, PHONE);
  if (!r) return;
  const all = r.hints.join('\n');
  assert.match(all, /text is cut off: "A text that is much too long" in \.cut/);
  assert.match(all, /low contrast 1\.9:1: "Pale text" in \.pale/);
  assert.match(all, /small to touch, 30 x 30 px: \.tiny/);
  assert.match(all, /uneven gaps 16, 16, 40 px in \.list/);
  assert.equal(r.hints.length, 4);
});

test('page: no contrast hint where the background is not plain, and none for hidden text', async (t) => {
  const r = await visit(t, `${GOOD}<div style="background:linear-gradient(#fff,#eee)"><p style="color:#ccc">On a gradient</p></div>
    <div style="position:relative;height:200px"><svg style="position:absolute;inset:0;width:100%;height:100%"><rect width="100%" height="100%"/></svg><p style="position:relative;color:#eee">On a drawing</p></div>
    <span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">Only for screen readers</span>
    <div style="height:0;overflow:hidden"><p style="color:#eee">Closed</p></div>`);
  if (r) assert.deepEqual(r.hints, []);
});
