import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './browser.js';
import { filesIn, readDesign, SIZES, type Design, type Page, type Size } from './design.js';
import { ToolError, type Answer } from './output.js';
import { startServer } from './server.js';
import { visitAll, type Link, type Visit, type VisitResult } from './visit.js';

export interface Finding { page?: string; size?: Size | '360'; state?: string; text: string }
export interface Picture { page: string; size: Size; state?: string; part?: number; path: string }
export interface CheckResult { ok: boolean; problems: Finding[]; hints: Finding[]; pictures: Picture[] }

export interface CheckOptions {
  /** Only these pages. */
  pages?: string[];
  /** Folder for full pages. */
  pictures?: string;
  /** Folder for parts that a model can read. Without both, the parts go to ".check" in the design. */
  parts?: string;
  visit?: (visits: Visit[]) => Promise<VisitResult[]>;
}

type Planned = Visit & { page: Page; size: Size | '360'; state?: string };

const MAX_HINTS = 12;

export async function checkDesign(folder: string, opts: CheckOptions = {}): Promise<CheckResult> {
  const design = readDesign(folder);
  const pages = choosePages(design, opts.pages ?? []);
  const problems: Finding[] = [];
  const hints: Finding[] = [];
  if (design.pages.length === 0) problems.push({ text: 'the folder has no page yet' });
  if (design.planned && !opts.pages?.length) {
    const known = new Set(design.pages.map((p) => p.file.toLowerCase()));
    for (const file of filesIn(design.folder, /\.html$/i)) if (!known.has(file.toLowerCase())) problems.push({ page: file, text: 'is not in the plan' });
  }
  for (const page of pages) if (!page.exists) problems.push({ page: page.file, text: 'is missing' });

  const existing = pages.filter((p) => p.exists);
  const strict = existing.filter((p) => !p.rough);
  const styles = strict.length ? stylesOf(design, problems) : undefined;
  const states = new Map<Page, string[]>();
  for (const page of strict) {
    const html = fs.readFileSync(path.join(design.folder, page.file), 'utf8');
    states.set(page, statesOf(html));
    if (!/<meta[^>]+name\s*=\s*["']?viewport/i.test(html)) problems.push({ page: page.file, text: 'has no viewport line' });
  }

  const save = opts.pictures || opts.parts ? { full: opts.pictures, parts: opts.parts } : { parts: ownFolder(design.folder) };
  const pictures: Picture[] = [];
  if (existing.length) {
    // Before the server, so that a computer without a browser gets this message at once.
    const chosen = opts.visit ? undefined : await launchBrowser();
    try {
      const server = await startServer(design.folder, { reload: false });
      try {
        const visits = existing.flatMap((page) => visitsFor(page, states.get(page) ?? [], server.address));
        const results = await (opts.visit ?? ((list: Visit[]) => visitAll(chosen!.browser, list)))(visits);
        const names = pictureNames(design);
        for (const page of existing) {
          const own = visits.map((visit, i) => ({ visit, result: results[i] })).filter((v) => v.visit.page === page);
          judge(design, page, own, states.get(page) ?? [], styles, problems, hints);
          for (const { visit, result } of own) pictures.push(...writePictures(save, names.get(page)!, visit, result));
        }
      } finally {
        await server.close();
      }
    } finally {
      await chosen?.browser.close();
    }
  }
  return { ok: problems.length === 0, problems, hints, pictures };
}

function choosePages(design: Design, wanted: string[]): Page[] {
  if (wanted.length === 0) return design.pages;
  return [...new Set(wanted)].map((name) => {
    const file = name.replaceAll('\\', '/').replace(/^\.\//, '');
    const page = design.pages.find((p) => p.file === file);
    if (!page) throw new ToolError(`"${name}" is not a page of this design. Pages: ${design.pages.map((p) => p.file).join(', ') || 'none'}`);
    return page;
  });
}

export function statesOf(html: string): string[] {
  const tags = html.match(/<meta\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi) ?? [];
  const tag = tags.find((t) => /\sname\s*=\s*["']?design-states\b/i.test(t)) ?? '';
  const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? '';
  return [...new Set(content.split(/\s+/).filter((s) => /^[\w-]+$/.test(s)))];
}

/** The one tokens.css of the design. */
function stylesOf(design: Design, problems: Finding[]): string | undefined {
  if (design.styles !== undefined) {
    const file = design.styles === '.' ? 'tokens.css' : `${design.styles}/tokens.css`;
    if (fs.existsSync(path.join(design.folder, file))) return file;
    problems.push({ text: `${file} is missing` });
    return undefined;
  }
  const found = filesIn(design.folder, /(^|\/)tokens\.css$/);
  if (found.length === 1) return found[0];
  problems.push({ text: found.length ? `there must be one tokens.css, and there are ${found.length}: ${found.join(', ')}` : 'tokens.css is missing' });
  return undefined;
}

function visitsFor(page: Page, states: string[], address: string): Planned[] {
  const url = address + page.file.split('/').map(encodeURIComponent).join('/');
  const at = (size: Size): Omit<Planned, 'pictures' | 'motion'> => ({ page, size, url, ...SIZES[size], phone: size === 'phone' });
  if (page.rough) return [{ ...at(page.sizes[0]), pictures: 'screen', motion: false }];
  return [
    ...page.sizes.map((size): Planned => ({ ...at(size), pictures: 'full', motion: false })),
    // The smallest phone, with motion, so that mistakes in the motion code are found too.
    { ...at('phone'), size: '360', width: 360, pictures: 'none', motion: true },
    ...states.flatMap((state) => page.sizes.map((size): Planned => ({ ...at(size), url: `${url}#${state}`, state, pictures: 'screen', motion: false }))),
  ];
}

function judge(design: Design, page: Page, own: Array<{ visit: Planned; result: VisitResult }>, states: string[], styles: string | undefined, problems: Finding[], hints: Finding[]): void {
  // The same mistake in another size or state is not listed again.
  const add = (list: Finding[]) => {
    const seen = new Set<string>();
    return (visit: Planned | undefined, text: string): void => {
      if (seen.has(text)) return;
      seen.add(text);
      list.push({ page: page.file, ...(visit && { size: visit.size }), ...(visit?.state && { state: visit.state }), text });
    };
  };
  const problem = add(problems);
  for (const { visit, result } of own) for (const text of result.errors) problem(visit, text);
  if (page.rough) return;

  const hint = add(hints);
  own.flatMap(({ visit, result }) => result.hints.map((text) => ({ visit, text }))).slice(0, MAX_HINTS).forEach(({ visit, text }) => hint(visit, text));

  const finished = own.filter(({ result }) => !result.errors.includes('the page did not finish loading'));
  if (styles && finished.length && !finished.some(({ result }) => result.loaded.includes(styles))) problem(undefined, `does not load ${styles}`);
  for (const file of new Set(finished.flatMap(({ result }) => result.loaded))) {
    if (styles && /(^|\/)tokens\.css$/.test(file) && file !== styles) problem(undefined, `loads ${file}, and the design's file is ${styles}`);
  }
  const planned = new Set(design.pages.map((p) => p.file));
  const exists = (rel: string): boolean => fs.existsSync(path.join(design.folder, rel));
  for (const { result } of finished) {
    for (const link of result.links) {
      const text = linkProblem(link, { page: page.file, anchors: result.anchors, states, planned, exists });
      if (text) problem(undefined, text);
    }
  }
  for (const state of states) {
    for (const { visit, result } of finished.filter((f) => f.visit.state === state)) {
      const plain = finished.find((f) => !f.visit.state && f.visit.size === visit.size)?.result.screen;
      if (plain && result.screen?.equals(plain)) problem(visit, 'looks the same as the page without it');
    }
  }
}

export function linkProblem(link: Link, at: { page: string; anchors: string[]; states: string[]; planned: Set<string>; exists(rel: string): boolean }): string | undefined {
  if (link.leaves) return undefined;
  const name = `the link "${link.text || link.href}"`;
  const href = link.href.trim();
  if (href === '' || href === '#' || /^javascript:/i.test(href)) return `${name} has no target`;
  const base = new URL(at.page.split('/').map(encodeURIComponent).join('/'), 'http://design.invalid/');
  if (!URL.canParse(href, base.href)) return `${name} has an address that is not valid: ${href}`;
  const url = new URL(href, base);
  if (url.origin !== base.origin) return `${name} leads to another site and has no data-leaves: ${href}`;
  const hash = decode(url.hash.slice(1));
  if (url.pathname === base.pathname) return !hash || hash === 'top' || at.anchors.includes(hash) || at.states.includes(hash) ? undefined : `${name} leads to #${hash}, which is not on the page`;
  const file = decode(url.pathname.slice(1));
  if (at.planned.has(file) || (file !== '' && !/(\.html|\/)$/i.test(file) && path.extname(file) && at.exists(file))) return undefined;
  return `${name} leads to ${file || '/'}, which is not a page of this design`;
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** One name for each page, the same in every run. Windows does not tell capital letters apart. */
export function pictureNames(design: Pick<Design, 'pages'>): Map<Page, string> {
  const taken = new Set<string>();
  return new Map(
    design.pages.map((page) => {
      const base = page.file.replace(/\.html$/i, '').replace(/[^\p{L}\p{N}._]+/gu, '-');
      let name = base;
      for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${base}~${i}`;
      taken.add(name.toLowerCase());
      return [page, name];
    }),
  );
}

function writePictures(save: { full?: string; parts?: string }, name: string, visit: Planned, result: VisitResult): Picture[] {
  if (visit.size === '360') return [];
  const { size, state } = visit;
  const base = `${name}${state ? `--${state}` : ''}-${size}`;
  const write = (folder: string, file: string, data: Buffer, part?: number): Picture => {
    const target = path.resolve(folder, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
    return { page: visit.page.file, size, ...(state && { state }), ...(part && { part }), path: target };
  };
  const full = result.full ?? result.screen;
  const parts = result.parts.length || !result.screen ? result.parts : [result.screen];
  return [
    ...(save.full && full ? [write(save.full, `${base}.png`, full)] : []),
    ...(save.parts ? parts.map((data, i) => write(save.parts!, `${base}-${i + 1}.png`, data, i + 1)) : []),
  ];
}

/** ".check" in the design, empty. */
function ownFolder(root: string): string {
  const folder = path.join(root, '.check');
  const mark = path.join(folder, '.gitignore');
  if (fs.existsSync(folder) && !fs.existsSync(mark)) throw new ToolError(`${folder} is not from this tool. Name another folder with --parts.`);
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  fs.mkdirSync(folder);
  fs.writeFileSync(mark, '*\n');
  return folder;
}

export function checkAnswer(result: CheckResult): Answer {
  const line = (f: Finding): string => `- ${f.page ? `${f.page}${f.state ? `#${f.state}` : ''}${f.size ? ` [${f.size}]` : ''}: ` : ''}${f.text}`;
  const text = [
    ...(result.ok ? ['Nothing to correct.'] : ['Must be corrected:', ...result.problems.map(line)]),
    ...(result.hints.length ? ['', 'Hints, they can be wrong:', ...result.hints.map(line)] : []),
    ...(result.pictures.length ? ['', 'Pictures:', ...result.pictures.map((p) => p.path)] : []),
  ].join('\n');
  return { json: { ...result }, text, code: result.ok ? 0 : 1 };
}
