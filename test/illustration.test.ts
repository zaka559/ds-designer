import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { pathToFileURL } from 'node:url';
import type { Browser } from 'playwright';
import { checkAnswer, checkDesign } from '../src/check.js';
import { addHelper } from '../src/effects.js';
import { startServer } from '../src/server.js';
import { PACKAGE, readSkill } from '../src/skills.js';
import { designFolder, html, openBrowser } from './helpers.js';

let browser: Browser | undefined;
before(async () => void (browser = await openBrowser()));
after(() => browser?.close());

test('illustration: the example of the skill draws a picture whose lights really move', async (t) => {
  const page = html('<!-- picture: shared --><!-- /picture --><div style="width:442px"><!-- picture: parts --><!-- /picture --></div><!-- picture: script --><!-- /picture -->').replace('</head>', '<link rel="stylesheet" href="illustrations/kit.css"></head>');
  const folder = designFolder(t, { 'index.html': page });
  const added = addHelper(folder, 'illustration');
  assert.deepEqual(added.files, ['illustrations/kit.mjs', 'illustrations/spots.mjs']);
  assert.deepEqual(addHelper(folder, 'illustration').files, []);
  fs.writeFileSync(path.join(folder, 'illustrations/draw.mjs'), /```js\r?\n([\s\S]*?)```/.exec(added.use[0])![1]);
  for (let run = 0; run < 2; run++) assert.equal(spawnSync(process.execPath, ['illustrations/draw.mjs'], { cwd: folder, encoding: 'utf8' }).stderr, '');
  const done = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
  assert.doesNotMatch(done, /NaN|undefined/);
  assert.equal(done.match(/class="art "/g)?.length, 1);

  if (!browser) return t.skip('no browser');
  const server = await startServer(folder, { reload: false });
  t.after(() => server.close());
  const view = await browser.newPage();
  t.after(() => view.close());
  await view.goto(`${server.address}index.html`);
  const offsets = (): Promise<number[]> => view.$$eval('.light', (all) => all.map((l) => parseFloat(getComputedStyle(l).strokeDashoffset.replace('calc(', ''))));
  const seen: number[][] = [];
  for (let i = 0; i < 4; i++) {
    seen.push(await offsets());
    await view.waitForTimeout(150);
  }
  assert.ok(seen[0].length >= 10);
  // Two values are not enough: a light that only jumps between its ends seems to stand still.
  assert.ok(seen[0].every((_, i) => new Set(seen.map((s) => s[i])).size >= 3));
});

test('illustration: the full examples draw without a broken shape, and the button has one middle', async () => {
  const load = (name: string) => import(pathToFileURL(path.join(PACKAGE, 'skills/illustrations', name)).href);
  const { concepts } = await load('concepts.mjs'), { styles } = await load('styles.mjs'), { hub } = await load('kit.mjs'), { states, floors } = await load('states.mjs');
  for (const [art, title] of [...concepts, ...styles, ...states, ...floors]) assert.doesNotMatch(art, /NaN|undefined/, title);
  const middles = [...hub(100, 60, 76, '').split('data-center')[1].matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(([, x, y, w, h]) => `${+x + +w / 2},${+y + +h / 2}`);
  assert.deepEqual([...new Set(middles)], ['100,60']);
  assert.match(readSkill('illustrations/concepts.mjs'), /export const concepts/);
});

test('illustration: a small picture takes every color from the brand', async (t) => {
  if (!browser) return t.skip('no browser');
  const { spotCss, spotDefs } = await import(pathToFileURL(path.join(PACKAGE, 'skills/illustrations/spots.mjs')).href), { states, floors } = await import(pathToFileURL(path.join(PACKAGE, 'skills/illustrations/states.mjs')).href);
  const all: string = [...states, ...floors].map(([art]: string[]) => art).join('');
  assert.doesNotMatch(all.replaceAll('#fff', ''), /(fill|stroke)="#[0-9a-f]{3,6}"/i);
  const view = await browser.newPage();
  t.after(() => view.close());
  const main = async (brand: string): Promise<string[]> => {
    await view.setContent(`<style>:root{--brand:${brand}} ${spotCss}</style>${spotDefs}${states[1][0]}`);
    return view.$eval('.spot', (spot) => ['--s-main', '--s-main-dark', '--s-pale'].map((name) => { const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); probe.style.fill = `var(${name})`; spot.append(probe); return getComputedStyle(probe).fill; }));
  };
  const green = await main('#0f9d63'), orange = await main('#ee5a14');
  assert.equal(green[0], 'rgb(15, 157, 99)');
  assert.ok(green.every((color, i) => color !== orange[i] && !/none|^$/.test(color)));
});

test('placeholder: every scene exists, and check lists the places that are still empty', async (t) => {
  const place = (name: string, kind: string, width: number, inside = '') => `<figure class="placeholder" data-artwork="${name}" style="width:${width}px"><svg aria-hidden="true"><use href="assets/placeholders.svg#${kind}"/></svg>${inside}<figcaption data-size="800 x 520">Photo: ${name}</figcaption></figure>`;
  const folder = designFolder(t, { 'tokens.css': ':root { --brand: #0f9d63; }', 'home.html': html(`${place('hero', 'landscape', 300)}${place('hero', 'landscape', 340)}${place('small', 'tall', 120)}${place('team', 'person', 200, '<img alt="Team" src="assets/team.svg">')}`).replace('</head>', '<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="assets/placeholders.css"></head>'), 'assets/team.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>' });
  const added = addHelper(folder, 'placeholder');
  assert.deepEqual(added.files, ['assets/placeholders.svg', 'assets/placeholders.css']);
  const scenes = [...fs.readFileSync(path.join(folder, 'assets/placeholders.svg'), 'utf8').matchAll(/<symbol id="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(/^- Kinds: ([\w, ]+)\./m.exec(added.use[0])![1].split(', '), scenes);
  if (!browser) return t.skip('no browser');

  const result = await checkDesign(folder);
  assert.deepEqual(result.problems, []);
  assert.equal(result.ok, true);
  assert.deepEqual(result.hints, []); // also not for the caption that hides in the small place
  assert.deepEqual(result.missing, [{ page: 'home.html', name: 'hero', text: 'Photo: hero', width: 340, height: 221 }, { page: 'home.html', name: 'small', text: 'Photo: small', width: 120, height: 78 }]);
  assert.match(checkAnswer(result).text, /still missing[^\n]*\n- home\.html: hero, "Photo: hero", 340 x 221 px/);

  // The scene is really drawn, in the brand color.
  const server = await startServer(folder, { reload: false });
  t.after(() => server.close());
  const view = await browser.newPage();
  t.after(() => view.close());
  await view.goto(`${server.address}home.html`);
  const size = (selector: string, pseudo: string) => view.$eval(selector, (el, p) => getComputedStyle(el, p).content, pseudo);
  assert.equal(await size('.placeholder figcaption', '::after'), 'none');
  await view.evaluate(() => document.body.classList.add('show-sizes'));
  assert.equal(await size('.placeholder figcaption', '::after'), '"800 x 520"');
});
