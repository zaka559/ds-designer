import assert from 'node:assert/strict';
import test, { after, before, type TestContext } from 'node:test';
import type { Browser, Page } from 'playwright';
import { addHelper } from '../src/effects.js';
import { readSkill } from '../src/skills.js';
import { startServer } from '../src/server.js';
import { visitAll } from '../src/visit.js';
import { designFolder, html, openBrowser } from './helpers.js';

let browser: Browser | undefined;
before(async () => void (browser = await openBrowser()));
after(() => browser?.close());

/** Black at the still moment, and white from second 16.5 to 19. */
const SHADER = 'void main() { gl_FragColor = vec4(vec3(step(16.5, t) * step(t, 19.)) + fract(t) * .1, 1.); }';
const body = (more = '') => `<style>*{margin:0} body{font:16px/1.5 sans-serif;color:#fff;background:#000} canvas{position:absolute;z-index:-1;width:300px;height:200px}</style>
  <canvas></canvas><p>Over the picture</p>${more}<script type="module">import { play } from './effects/play.js'; play(document.querySelector('canvas'), '${SHADER}', { still: 8 });</script>`;

async function serve(t: TestContext, text: string): Promise<string> {
  const folder = designFolder(t, { 'a.html': html(text) });
  addHelper(folder, 'effect');
  const server = await startServer(folder, { reload: false });
  t.after(() => server.close());
  return `${server.address}a.html`;
}

async function open(t: TestContext, address: string, init = ''): Promise<Page> {
  const page = await browser!.newPage({ viewport: { width: 320, height: 240 } });
  t.after(() => page.close());
  await page.addInitScript(init);
  await page.goto(address);
  await page.waitForTimeout(400);
  return page;
}
async function moves(page: Page): Promise<boolean> {
  const one = await page.screenshot();
  await page.waitForTimeout(350);
  return !one.equals(await page.screenshot());
}

test('effect: moves, and stands still with reduced motion, on a slow device and in a small picture', async (t) => {
  if (!browser) return t.skip('no browser');
  const address = await serve(t, body());
  const page = await open(t, address);
  assert.equal(await moves(page), true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await moves(page), false);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await moves(page), true);

  const slow = await open(t, address, 'WebGLRenderingContext.prototype.readPixels = () => { const end = performance.now() + 60; while (performance.now() < end); };');
  await slow.waitForTimeout(1500);
  assert.equal(await moves(slow), false);
  assert.equal(await moves(await open(t, address, "window.name = 'ds-small'")), false);
  const none = await open(t, address, 'HTMLCanvasElement.prototype.getContext = () => null');
  assert.equal(await none.locator('canvas').count(), 0);
});

test('check: words over a moving background are measured at several moments', async (t) => {
  if (!browser) return t.skip('no browser');
  const look = async (text: string) => (await visitAll(browser!, [{ url: await serve(t, text), width: 1440, height: 900, phone: false, pictures: 'full', motion: false }]))[0];
  const canvas = await look(body('<p style="margin-top:300px">Beside it</p>'));
  assert.deepEqual(canvas.errors, []);
  assert.deepEqual(canvas.hints, ['low contrast 1.0:1 at some moments of the moving background: "Over the picture" in p']);

  const shape = await look(`<style>*{margin:0} body{color:#fff;background:#000} p{position:relative} i{position:absolute;top:0;left:600px;width:200px;height:100px;background:#fff;animation:go 16s linear infinite} @keyframes go{50%{transform:translateX(-600px)}}</style><i></i><p>A shape passes</p>`);
  assert.match(shape.hints.join(), /at some moments of the moving background: "A shape passes"/);

  const calm = await look(body().replace('step(16.5, t)', '0.'));
  assert.deepEqual(calm.hints, []);
});

test('effect: a mistake in the shader is a problem of the page', async (t) => {
  if (!browser) return t.skip('no browser');
  const [r] = await visitAll(browser, [{ url: await serve(t, body().replace('void main', 'void mian')), width: 390, height: 844, phone: true, pictures: 'screen', motion: false }]);
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /^script error: The shader has a mistake/);
});

test('effect: the recipes of the shader skill work with the helper', async (t) => {
  if (!browser) return t.skip('no browser');
  assert.match(addHelper(designFolder(t, {}), 'effect').use[0], /guide shader-glsl\/references\/glsl-cookbook\.md/);
  const recipes = readSkill('shader-glsl/references/glsl-cookbook.md').split('## Image transition shaders')[0];
  const code = [...recipes.matchAll(/```glsl\r?\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
  assert.match(code, /float warped/);
  const shader = `${code}\nvoid main() { vec2 p = (gl_FragCoord.xy - .5 * size) / size.y; float n = warped(p, t) + gradNoise(p * 4.) + valueNoise(p); gl_FragColor = vec4(palette(n, vec3(.5), vec3(.5), vec3(1.), vec3(0., .33, .67)) * fill(sdHexagon(p, .4)) + .2, 1.); }`;
  const page = await open(t, await serve(t, body().replace(`'${SHADER}'`, () => JSON.stringify(shader))));
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.reload();
  await page.waitForTimeout(600);
  assert.deepEqual(errors, []);
  assert.equal(await page.locator('canvas').count(), 1);
});
