import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, before, type TestContext } from 'node:test';
import type { Browser, Page } from 'playwright';
import { startServer } from '../src/server.js';
import { designFolder, html, openBrowser, request } from './helpers.js';

let browser: Browser | undefined;
before(async () => { browser = await openBrowser(); });
after(() => browser?.close());

const PAGES = {
  'design.json': JSON.stringify({ version: 1, pages: [{ file: 'T1/home.html', title: 'Home' }, { file: 'app.html', title: 'App', sizes: ['phone'] }, { file: 'later.html', title: 'Later' }] }),
  'T1/home.html': html('<div style="height:1500px">home</div>'),
  'app.html': html('app'),
};
const sizeOf = (png: Buffer): string => `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;

async function open(t: TestContext): Promise<{ page: Page; target: string } | undefined> {
  if (!browser) return void t.skip('no browser');
  const folder = designFolder(t, PAGES);
  const server = await startServer(folder);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  t.after(async () => { await context.close(); await server.close(); });
  const page = await context.newPage();
  await page.goto(server.address);
  await page.locator('#export').click();
  return { page, target: path.join(folder, 'export') };
}
test('export: only the start page may ask, and unknown pages are refused', async (t) => {
  const folder = designFolder(t, PAGES);
  const server = await startServer(folder);
  t.after(() => server.close());
  const ask = (query: string, site?: string) => request(server.address, `/_ds/export?${query}`, { headers: site ? { 'sec-fetch-site': site } : {} });
  assert.equal((await ask('picture=phone:app.html')).status, 403);
  assert.equal((await ask('picture=phone:app.html', 'cross-site')).status, 403);
  for (const [query, text] of [['', /No page is chosen/], ['picture=desktop:app.html', /no picture/], ['picture=phone:later.html', /no picture/], ['picture=phone:../x.html', /no picture/]] as const) {
    const answer = await ask(query, 'same-origin');
    assert.equal(answer.status, 500, query);
    assert.match(answer.body, text);
  }
  assert.equal(fs.existsSync(path.join(folder, 'export')), false);
});

test('export: the page in view is saved in full length, and the design does not count as changed', async (t) => {
  const v = await open(t);
  if (!v) return;
  const version = () => v.page.evaluate(async () => (await fetch('/_ds/version')).text());
  const before = await version();
  assert.equal(await v.page.locator('#save').textContent(), 'Export 1 picture');
  await v.page.locator('#save').click();
  await v.page.locator('.toast', { hasText: '1 picture saved' }).waitFor();
  await v.page.evaluate(() => { navigator.clipboard.writeText = async (text) => { document.title = text; }; });
  await v.page.getByRole('button', { name: 'Copy path' }).click();
  await v.page.getByRole('button', { name: 'Copied' }).waitFor();
  assert.equal(await v.page.title(), v.target);
  assert.equal(await v.page.locator('#exporter').isVisible(), false);
  assert.deepEqual(fs.readdirSync(v.target), ['T1-home-desktop.png']);
  assert.match(sizeOf(fs.readFileSync(path.join(v.target, 'T1-home-desktop.png'))), /^1440x15\d\d$/);
  await v.page.waitForTimeout(300);
  assert.equal(await version(), before);
});

test('export: several pages, without sizes and pages that do not exist, and other files stay', async (t) => {
  const v = await open(t);
  if (!v) return;
  fs.mkdirSync(v.target);
  fs.writeFileSync(path.join(v.target, 'mine.txt'), 'mine');
  assert.equal(await v.page.locator('#choice fieldset').count(), 2);
  assert.equal(await v.page.locator('#choice input').count(), 3);
  await v.page.getByLabel('All mobile').check();
  assert.equal(await v.page.locator('#save').textContent(), 'Export 3 pictures');
  await v.page.locator('#save').click();
  await v.page.locator('.toast', { hasText: '3 pictures saved' }).waitFor();
  assert.deepEqual(fs.readdirSync(v.target).sort(), ['T1-home-desktop.png', 'T1-home-mobile.png', 'app-mobile.png', 'mine.txt']);
  assert.equal(sizeOf(fs.readFileSync(path.join(v.target, 'app-mobile.png'))), '390x844');
});

test('export: a link that leads out of the design is refused', async (t) => {
  const v = await open(t);
  if (!v) return;
  const outside = path.join(v.target, '..', '..', 'outside');
  fs.mkdirSync(outside);
  fs.symlinkSync(outside, v.target, 'junction');
  await v.page.locator('#save').click();
  await v.page.locator('.toast.error', { hasText: 'is a link' }).waitFor();
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('export: without a choice the button is off, and a problem is shown', async (t) => {
  const v = await open(t);
  if (!v) return;
  const box = (page: string, size: string) => v.page.getByRole('group', { name: page }).getByLabel(size);
  await box('Home', 'Desktop').uncheck();
  assert.equal(await v.page.locator('#save').isDisabled(), true);
  await box('App', 'Mobile').check();
  await v.page.route('**/_ds/export*', (route) => route.fulfill({ status: 500, body: 'App: the page did not finish loading' }));
  await v.page.locator('#save').click();
  await v.page.locator('.toast.error', { hasText: 'did not finish loading' }).waitFor();
  // The window stays open, and the message can be closed there.
  await v.page.getByRole('button', { name: 'Close message' }).click();
  assert.equal(await v.page.locator('.toast').count(), 0);
  assert.equal(await v.page.locator('#save').isDisabled(), false);
});
