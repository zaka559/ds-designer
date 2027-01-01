import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, before, type TestContext } from 'node:test';
import type { Browser, BrowserContextOptions, Page } from 'playwright';
import { startServer } from '../src/server.js';
import { designFolder, html, openBrowser } from './helpers.js';

let browser: Browser | undefined;
before(async () => { browser = await openBrowser(); });
after(() => browser?.close());

const tall = '<div style="height:3000px">tall</div>';
const PAGES = {
  'design.json': JSON.stringify({ version: 1, pages: [{ file: 'T1/home.html', title: 'Home' }, { file: 'T2/app page.html', title: 'App', sizes: ['phone'] }, { file: 'later.html', title: 'Later' }] }),
  'T1/home.html': html(`<a id="app" href="../T2/app%20page.html">App</a> <a id="out" href="https://example.com/x">Out</a> <a id="login" data-leaves="Login" href="login.html">Login</a><form method="post"><button id="send">Send</button></form>${tall}`),
  'T2/app page.html': html(`<a id="home" href="../T1/home.html">Home</a>${tall}`),
};

async function open(t: TestContext, query = '', context: BrowserContextOptions = {}, files: Record<string, string> = PAGES): Promise<{ page: Page; folder: string; address: string } | undefined> {
  if (!browser) return void t.skip('no browser');
  const folder = designFolder(t, files);
  const server = await startServer(folder);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...context });
  t.after(async () => { await ctx.close(); await server.close(); });
  const page = await ctx.newPage();
  await page.goto(server.address + query);
  return { page, folder, address: server.address };
}
const PHONE: BrowserContextOptions = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const inner = (page: Page) => page.frameLocator('#stage iframe');
const current = (page: Page) => page.locator('#pages [aria-current="page"]').getAttribute('title');

test('view: the phone page is 390 px wide in the rim, also after a link', async (t) => {
  const v = await open(t, '?page=T1/home.html&size=phone');
  if (!v) return;
  const width = () => inner(v.page).locator('html').evaluate((el) => [el.clientWidth, innerWidth, innerHeight]);
  assert.deepEqual(await width(), [390, 390, 844]);
  await inner(v.page).locator('#app').click();
  await inner(v.page).locator('#home').waitFor();
  assert.deepEqual(await width(), [390, 390, 844]);
  assert.equal(await current(v.page), 'T2/app page.html');
  assert.equal(await v.page.locator('#sizes').isVisible(), false); // only planned for the phone
  assert.match(decodeURIComponent(v.page.url().replaceAll('+', ' ')), /page=T2\/app page\.html&size=phone$/);
});

test('view: the desktop page is 1440 px wide, and a page planned only for the phone changes to it', async (t) => {
  const v = await open(t, '', { viewport: { width: 1024, height: 768 } });
  if (!v) return;
  assert.equal(await inner(v.page).locator('html').evaluate(() => innerWidth), 1440);
  await inner(v.page).locator('#app').click();
  await v.page.locator('#stage.phone').waitFor();
  assert.equal(await inner(v.page).locator('html').evaluate(() => innerWidth), 390);
});

test('view: a wide window shows the desktop page from edge to edge', async (t) => {
  const v = await open(t, '?list=hidden', { viewport: { width: 1920, height: 900 } });
  if (!v) return;
  assert.equal(await inner(v.page).locator('html').evaluate(() => innerWidth), 1920);
  const box = await v.page.locator('#stage iframe').boundingBox();
  assert.deepEqual([box!.x, box!.width], [0, 1920]);
  await v.page.locator('#toggle').click(); // the page list takes a part of the width
  await v.page.waitForFunction(() => (document.querySelector('#stage iframe') as HTMLIFrameElement).contentWindow!.innerWidth === document.querySelector('#stage')!.clientWidth);
});

test('view: a phone gets the page without bar and rim at the same address', async (t) => {
  const v = await open(t, '?page=T1/home.html&size=phone', PHONE);
  if (!v) return;
  await v.page.waitForURL('**/T1/home.html');
  assert.equal(await v.page.locator('iframe').count(), 0);
  await v.page.goto(v.address); // more than one page: a plain list
  assert.deepEqual((await v.page.locator('nav a').allTextContents()).map((text) => text.trim()), ['Home', 'App', 'Later Not designed yet']);
  assert.equal(await v.page.locator('#sizes').isVisible(), false);
  assert.equal(await v.page.locator('iframe').count(), 0);
});

test('view: a phone goes straight to the only page', async (t) => {
  const v = await open(t, '', PHONE, { 'only.html': html('one') });
  if (v) await v.page.waitForURL('**/only.html');
});

test('view: the start page never scrolls sideways', async (t) => {
  const v = await open(t);
  if (!v) return;
  for (const width of [1440, 1024, 700, 610, 390]) {
    // A tab for each width: changing to a small window loads the page again.
    const page = await v.page.context().newPage();
    await page.setViewportSize({ width, height: 700 });
    await page.goto(v.address);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}`);
    if (width > 600) assert.ok(await page.locator('#hide').evaluate((el) => el.getBoundingClientRect().right <= innerWidth), `bar at ${width}`);
  }
});

test('view: the size changes with the keyboard', async (t) => {
  const v = await open(t);
  if (!v) return;
  await v.page.locator('[value="desktop"]').focus();
  await v.page.keyboard.press('ArrowRight');
  await v.page.locator('#stage.phone').waitFor();
  assert.match(v.page.url(), /size=phone/);
});

test('view: a saved file loads the page again at the same place, and a new page appears in the list', async (t) => {
  const v = await open(t, '?size=phone', {}, { 'home.html': html(tall) });
  if (!v) return;
  await inner(v.page).locator('html').evaluate(() => scrollTo(0, 900));
  await v.page.waitForTimeout(300);
  fs.writeFileSync(path.join(v.folder, 'home.html'), html(`${tall}<b id="new">new</b>`));
  await inner(v.page).locator('#new').waitFor({ state: 'attached' });
  await v.page.waitForTimeout(300);
  assert.equal(await inner(v.page).locator('html').evaluate(() => scrollY), 900);
  fs.writeFileSync(path.join(v.folder, 'second.html'), html('', 'Second'));
  await v.page.locator('#pages a', { hasText: 'Second' }).waitFor();
});

test('view: the chosen size stays after a page that has only the other one', async (t) => {
  const v = await open(t, '?page=T1/home.html&size=desktop');
  if (!v) return;
  await v.page.locator('#pages a', { hasText: 'App' }).click();
  await v.page.locator('#stage.phone').waitFor();
  await v.page.locator('#pages a', { hasText: 'Home' }).click();
  await v.page.locator('#stage.desktop').waitFor();
  assert.equal(await v.page.locator('#stage iframe').count(), 1);
});

test('view: the page list hides with the button and the keyboard, and stays hidden after loading again', async (t) => {
  const v = await open(t);
  if (!v) return;
  const list = v.page.locator('#pages');
  const wide = () => v.page.locator('#stage').evaluate((el) => el.clientWidth);
  const before = await wide();
  await v.page.locator('#toggle').click();
  assert.equal(await list.isVisible(), false);
  assert.ok(await wide() > before);
  await v.page.reload();
  assert.equal(await list.isVisible(), false);
  assert.equal(await v.page.locator('#toggle').getAttribute('aria-expanded'), 'false');
  await v.page.keyboard.press('Control+b');
  assert.equal(await list.isVisible(), true);
});

test('view: the toolbar hides, stays hidden after loading again, and comes back', async (t) => {
  const v = await open(t);
  if (!v) return;
  const header = v.page.locator('header');
  await v.page.locator('#hide').click();
  assert.equal(await header.isVisible(), false);
  assert.equal(await v.page.locator('#stage').evaluate((el) => el.clientHeight), 1000);
  await v.page.reload();
  assert.equal(await header.isVisible(), false);
  assert.equal(await v.page.locator('#pages').isVisible(), true); // the list is separate
  await v.page.locator('#unhide').focus();
  await v.page.keyboard.press('Enter');
  assert.equal(await header.isVisible(), true);
  assert.equal(await v.page.locator('#unhide').isVisible(), false);
});

test('view: a question of the browser works in the design', async (t) => {
  const v = await open(t, '', {}, { 'home.html': html('<button onclick="this.textContent = confirm(\'Delete?\')">Delete</button>') });
  if (!v) return;
  v.page.on('dialog', (dialog) => dialog.accept());
  await inner(v.page).locator('button').click();
  assert.equal(await inner(v.page).locator('button').textContent(), 'true');
});

test('view: a saved page gets a mark until it is opened, and a planned page appears when it is saved', async (t) => {
  const v = await open(t, '?page=T1/home.html');
  if (!v) return;
  const app = v.page.locator('#pages a', { hasText: 'App' });
  fs.writeFileSync(path.join(v.folder, 'T2/app page.html'), html('<b>changed</b>'));
  await app.locator('.dot').waitFor();
  assert.match((await v.page.locator('#note').textContent())!, /^App changed at /);
  await app.click();
  assert.equal(await app.locator('.dot').count(), 0);

  await v.page.locator('#pages a', { hasText: 'Later' }).click();
  assert.equal(await v.page.locator('#stage').innerText().then((text) => text.split('\n')[0]), 'Later is not designed yet');
  fs.writeFileSync(path.join(v.folder, 'later.html'), html('<b id="now">now</b>'));
  await inner(v.page).locator('#now').waitFor();
});

test('view: the small pictures load, take no focus and do not ask for changes themselves', async (t) => {
  const v = await open(t, '?page=T1/home.html');
  if (!v) return;
  const small = v.page.locator('#pages iframe');
  assert.equal(await small.count(), 2); // the planned page has none
  await v.page.frameLocator('#pages iframe').first().locator('#app').waitFor({ state: 'attached' });
  assert.deepEqual(await small.evaluateAll((all) => all.map((el) => (el as HTMLIFrameElement).inert)), [true, true]);
  const asked: string[] = [];
  v.page.on('request', (r) => { if (r.url().endsWith('/_ds/version')) asked.push(r.frame().name()); });
  await v.page.waitForTimeout(1500);
  assert.ok(asked.length > 0 && !asked.includes('ds-small'), asked.join());
});

test('view: links that leave and forms that send show a note and stay', async (t) => {
  const v = await open(t, 'T1/home.html');
  if (!v) return;
  for (const [id, text] of [['out', 'Leaves the design: https://example.com/x'], ['login', 'Leaves the design: Login'], ['send', 'Nothing is sent from a design.']]) {
    await v.page.locator(`#${id}`).click();
    assert.equal(await v.page.locator('[role="status"]').textContent(), text);
    assert.match(v.page.url(), /T1\/home\.html$/);
  }
});

test('view: the states of a page stand below it and open', async (t) => {
  const files = { 'cart.html': html('<p>Cart</p><p id="empty">Nothing here</p><a href="home.html">Home</a>', 'Cart').replace('<title>', '<meta name="design-states" content="empty form-error"><title>'), 'home.html': html('<p>Home</p>', 'Home') };
  const v = await open(t, '?page=cart.html', {}, files);
  if (!v) return;
  assert.deepEqual(await v.page.locator('#pages ul a').allTextContents(), ['Empty', 'Form error']);
  await v.page.locator('#pages').getByText('Empty').click();
  assert.equal(await inner(v.page).locator('html').evaluate(() => location.hash), '#empty');
  assert.equal(await current(v.page), 'cart.html#empty');
  await inner(v.page).locator('a').click();
  await inner(v.page).getByText('Home').waitFor();
  assert.equal(await current(v.page), 'home.html');
  // A phone has the same list.
  const phone = await open(t, '', PHONE, files);
  assert.equal(await phone!.page.locator('#pages').getByText('Empty').getAttribute('href'), '/cart.html#empty');
});
