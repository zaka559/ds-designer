import type { Browser, Page } from 'playwright';
import { decode } from './design.js';
import { contrastOn, innerBoxes, measure, overMoving, showMoment, type Artwork, type Text } from './measure.js';

export interface Visit {
  url: string;
  width: number;
  height: number;
  phone: boolean;
  /** full: the whole page after scrolling through it. screen: only what is seen first. */
  pictures: 'full' | 'screen' | 'none';
  /** false: a full page without the parts for a model. */
  parts?: boolean;
  motion: boolean;
}

export interface Link {
  text: string;
  /** As it is written in the page. */
  href: string;
  leaves: boolean;
}

export interface VisitResult {
  errors: string[];
  hints: string[];
  links: Link[];
  /** Every id and name that "#..." can lead to. */
  anchors: string[];
  artwork: Artwork[];
  /** Paths of this site that were loaded, for example "T1/tokens.css". */
  loaded: string[];
  screen?: Buffer;
  full?: Buffer;
  parts: Buffer[];
}

const MAX_HEIGHT = 20_000;
const PART_HEIGHT = 1800;
const AT_ONCE = 4;
const LOAD_MS = 15_000;
const READY_MS = 5_000;
/** Seconds of a moving background that are looked at. */
const MOMENTS = [0, 3, 8, 17, 31, 54];
const MOMENTS_MS = 8_000;

/** The results have the order of the visits. */
export async function visitAll(browser: Browser, visits: Visit[]): Promise<VisitResult[]> {
  const results: VisitResult[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, visits.length) }, async () => {
      while (next < visits.length) {
        const i = next++;
        results[i] = await visitOne(browser, visits[i]);
      }
    }),
  );
  return results;
}

async function visitOne(browser: Browser, visit: Visit): Promise<VisitResult> {
  const result: VisitResult = { errors: [], hints: [], links: [], anchors: [], artwork: [], loaded: [], parts: [] };
  const limit = Number(process.env.DS_DESIGNER_PAGE_TIMEOUT_MS) || 45_000;
  const context = await browser.newContext({
    viewport: { width: visit.width, height: visit.height },
    isMobile: visit.phone,
    hasTouch: visit.phone,
    reducedMotion: visit.motion ? 'no-preference' : 'reduce',
  });
  let timer: NodeJS.Timeout | undefined;
  try {
    const page = await context.newPage();
    await listen(page, visit, result);
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('late')), limit);
    });
    const work = look(page, visit, result, Math.min(LOAD_MS, limit));
    work.catch(() => {}); // it also fails when the page is closed after the time limit
    await Promise.race([work, late]);
  } catch (err) {
    const { name, message } = err as Error;
    result.errors.push(message === 'late' || name === 'TimeoutError' ? 'the page did not finish loading' : `the page could not be opened: ${message.split('\n')[0]}`);
  } finally {
    clearTimeout(timer);
    // Not awaited: a page with an endless script does not answer. Closing the browser ends it.
    context.close().catch(() => {});
  }
  result.errors = [...new Set(result.errors)];
  return result;
}

async function listen(page: Page, visit: Visit, result: VisitResult): Promise<void> {
  const { origin } = new URL(visit.url);
  const foreign = (url: string): void => void result.errors.push(`request to another site: ${url}`);
  page.on('pageerror', (err) => result.errors.push(`script error: ${err.message}`));
  page.on('console', (message) => {
    const text = message.text();
    // These two are found below with their address.
    if (message.type() === 'error' && !/Content Security Policy|^Failed to load resource/.test(text)) result.errors.push(`script error: ${text}`);
  });
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== origin) return;
    const file = decode(url.pathname.slice(1));
    if (response.status() < 400) result.loaded.push(file);
    else result.errors.push(`${file} could not be loaded: it is missing, or the tool does not serve this type`);
  });
  await page.exposeFunction('dsForeign', foreign);
  await page.addInitScript(() => {
    // Functions that tsx has compiled need this name when they are sent to the page.
    (globalThis as any).__name ??= (f: unknown) => f;
    addEventListener('securitypolicyviolation', (event) => {
      if (/^(https?|wss?):/.test(event.blockedURI)) (globalThis as any).dsForeign(event.blockedURI);
    });
  });
  // The content policy does not stop a page that sends the whole window to another site.
  await page.route(
    (url) => /^https?:$/.test(url.protocol) && url.origin !== origin,
    (route) => {
      foreign(route.request().url());
      return route.abort();
    },
  );
}

async function look(page: Page, visit: Visit, result: VisitResult, loadMs: number): Promise<void> {
  await page.goto(visit.url, { waitUntil: 'load', timeout: loadMs });
  await ready(page);
  const shot = (y: number, height: number, fullPage: boolean): Promise<Buffer> =>
    page.screenshot({ animations: 'disabled', fullPage, clip: { x: 0, y, width: visit.width, height } });

  // Before scrolling, so that a state can be compared with the page as it opens.
  if (visit.pictures !== 'none') result.screen = await shot(0, visit.height, false);
  if (visit.pictures !== 'screen') {
    await page.evaluate(scrollThrough, MAX_HEIGHT);
    await ready(page);
    await page.waitForTimeout(300);
  }
  if (visit.pictures === 'full') result.hints.push(...(await openBoxes(page, visit)));

  const measured = await page.evaluate(measure, { width: visit.width, phone: visit.phone, hints: visit.pictures === 'full' });
  result.errors.push(...measured.errors);
  result.hints.push(...measured.hints);
  result.links = measured.links;
  result.anchors = measured.anchors;
  result.artwork = measured.artwork;

  if (visit.pictures !== 'full') return;
  if (measured.height > MAX_HEIGHT) result.hints.push(`the page is ${measured.height} px high. The pictures end at ${MAX_HEIGHT} px`);
  const height = Math.min(Math.max(measured.height, visit.height), MAX_HEIGHT);
  result.full = await shot(0, height, true);
  if (visit.parts === false) return;
  for (let y = 0; y < height; y += PART_HEIGHT) result.parts.push(await shot(y, Math.min(PART_HEIGHT, height - y), true));
  result.hints.push(...(await readable(page, visit.width, height, measured.texts)));
}

/** An app screen scrolls in a box instead of as a page. A higher window shows all of it. Names the boxes that still hide something. */
async function openBoxes(page: Page, { width, height }: Visit): Promise<string[]> {
  let boxes = await page.evaluate(innerBoxes);
  const resize = async (to: number): Promise<void> => {
    await page.setViewportSize({ width, height: to });
    await ready(page);
    await page.waitForTimeout(100);
  };
  // A page that scrolls as a whole stays as it is, because its parts can have the height of the window.
  const screen = boxes.length > 0 && (await page.evaluate(() => document.documentElement.scrollHeight)) <= height + 1;
  const fixed = new Set<number>();
  for (let tries = 0; screen && tries < 12; tries++) {
    const [box] = boxes.filter((b) => !fixed.has(b.id)).sort((a, b) => a.hidden - b.hidden);
    const more = Math.min(box?.hidden ?? 0, MAX_HEIGHT - height);
    if (more <= 0) break;
    await resize(height + more);
    const after = await page.evaluate(innerBoxes);
    if (box.hidden - (after.find((b) => b.id === box.id)?.hidden ?? 0) > more * 0.3) {
      height += more;
      boxes = after;
    } else {
      fixed.add(box.id); // its height does not depend on the window
      await resize(height);
    }
  }
  return boxes.map((b) => `not fully in the picture: ${b.name} scrolls inside of the page and hides ${b.hidden} px`);
}

/** Words over a moving background, at several moments. The last step, because it changes the page. */
async function readable(page: Page, width: number, height: number, all: Text[]): Promise<string[]> {
  await page.evaluate(showMoment, 0); // first, so that nothing starts to run
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // A shape can reach a word later, so every moment counts.
  const over = new Set<number>();
  for (const seconds of MOMENTS) {
    await page.evaluate(showMoment, seconds);
    (await page.evaluate(overMoving, all)).forEach((yes, i) => yes && over.add(i));
  }
  const texts = all.filter((t, i) => over.has(i) && t.lines.every((l) => l.y >= 0 && l.y + l.height <= height));
  if (!texts.length) return [];
  await page.addStyleTag({ content: '*, ::before, ::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; transition: none !important; }' });
  const lines = texts.flatMap((t) => t.lines);
  const top = Math.floor(Math.min(...lines.map((l) => l.y))), bottom = Math.ceil(Math.max(...lines.map((l) => l.y + l.height)));
  const worst = texts.map(() => 21), end = Date.now() + MOMENTS_MS;
  for (const seconds of MOMENTS) {
    if (Date.now() > end) break;
    await page.evaluate(showMoment, seconds);
    const png = (await page.screenshot({ fullPage: true, clip: { x: 0, y: top, width, height: bottom - top } })).toString('base64');
    (await page.evaluate(contrastOn, { png, top, texts })).forEach((ratio, i) => (worst[i] = Math.min(worst[i], ratio)));
  }
  return texts.flatMap((t, i) => (worst[i] < t.need ? [`low contrast ${worst[i].toFixed(1)}:1 at some moments of the moving background: "${t.text}" in ${t.name}`] : []));
}

/** Fonts and pictures are there, or the waiting time is over. */
const ready = (page: Page): Promise<unknown> =>
  page.evaluate(
    (ms) =>
      Promise.race([
        new Promise((resolve) => setTimeout(resolve, ms)),
        Promise.all([document.fonts.ready, ...[...document.images].filter((i) => !i.complete && i.loading !== 'lazy').map((i) => i.decode().catch(() => {}))]).then(() => undefined),
      ]),
    READY_MS,
  );

/** Content that appears while scrolling is only in the pictures when somebody has scrolled there. */
async function scrollThrough(max: number): Promise<void> {
  for (let y = 0; y < Math.min(document.documentElement.scrollHeight, max); y += Math.round(innerHeight * 0.8)) {
    scrollTo({ top: y, behavior: 'instant' });
    await new Promise((resolve) => setTimeout(resolve, 60));
  }
  scrollTo({ top: 0, behavior: 'instant' });
}
