import fs from 'node:fs';
import path from 'node:path';
import { ToolError } from './output.js';

export type Size = 'desktop' | 'phone';
export const SIZES: Record<Size, { width: number; height: number }> = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
};
const BOTH: Size[] = ['desktop', 'phone'];

export interface Page {
  /** Relative to the design folder, with "/". */
  file: string;
  title: string;
  sizes: Size[];
  /** A first idea: only the first screen counts. */
  rough: boolean;
  exists: boolean;
  /** Open with "#name", for example an empty cart. */
  states: string[];
}

export interface Design {
  /** Without symbolic links. */
  folder: string;
  name: string;
  styles?: string;
  icons?: string;
  /** design.json lists the pages, so a page that is not in it is a mistake. */
  planned: boolean;
  pages: Page[];
}

/** A path that stays in the design folder and is not hidden. ":" would reach other streams of a file on Windows. */
export const isInside = (rel: string): boolean =>
  rel.split('/').every((part) => part !== '' && !part.startsWith('.') && !/[\\:\0]/.test(part));

/** The states that a page names in its "design-states" line. */
export function statesOf(html: string): string[] {
  const tags = html.match(/<meta\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi) ?? [];
  const tag = tags.find((t) => /\sname\s*=\s*["']?design-states\b/i.test(t)) ?? '';
  const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? '';
  return [...new Set(content.split(/\s+/).filter((s) => /^[\w-]+$/.test(s)))];
}

/** A wrong "%" stays as it is. */
export function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function readDesign(folder: string): Design {
  let root: string;
  try {
    root = fs.realpathSync(path.resolve(folder));
    if (!fs.statSync(root).isDirectory()) throw new Error();
  } catch {
    throw new ToolError(`The folder "${folder}" does not exist.`);
  }
  const plan = readPlan(path.join(root, 'design.json'));
  const listed = plan.pages as Array<Partial<Page>> | undefined;
  const pages = (listed ?? filesIn(root, /\.html$/i).map((file): Partial<Page> => ({ file }))).map((page): Page => {
    const file = page.file!;
    const html = readIfFile(path.join(root, file));
    return {
      file,
      title: page.title ?? titleOf(html) ?? file.replace(/\.html$/i, ''),
      sizes: page.sizes ?? BOTH,
      rough: page.rough ?? false,
      exists: html !== undefined,
      states: statesOf(html ?? ''),
    };
  });
  return { folder: root, name: path.basename(root), styles: plan.styles as string, icons: plan.icons as string, planned: listed !== undefined, pages };
}

function readPlan(file: string): Record<string, unknown> {
  const text = readIfFile(file);
  if (text === undefined) return {};
  const wrong = (what: string): never => {
    throw new ToolError(`design.json: ${what}`);
  };
  let plan: Record<string, unknown>;
  try {
    plan = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (err) {
    return wrong(`not valid JSON. ${(err as Error).message}`);
  }
  if (plan === null || typeof plan !== 'object' || Array.isArray(plan)) wrong('must be an object');
  if (plan.version !== 1) wrong('"version" must be 1');
  for (const key of ['styles', 'icons']) if (plan[key] !== undefined && typeof plan[key] !== 'string') wrong(`"${key}" must be a text`);
  if (plan.styles !== undefined && plan.styles !== '.' && !isInside(plan.styles as string)) wrong('"styles" must be a folder in the design folder');
  if (plan.pages === undefined) return plan;
  if (!Array.isArray(plan.pages)) wrong('"pages" must be a list');
  const seen = new Set<string>();
  for (const page of plan.pages as unknown[]) {
    if (page === null || typeof page !== 'object') wrong('each page must be an object');
    const { file, title, sizes, rough } = page as Record<string, unknown>;
    if (typeof file !== 'string' || !/\.html$/i.test(file) || !isInside(file) || file.startsWith('_ds/')) {
      wrong(`"file" must be an .html file in the design folder, and is ${JSON.stringify(file)}`);
    }
    // Windows does not tell capital letters apart.
    const key = (file as string).toLowerCase();
    if (seen.has(key)) wrong(`${file} is listed twice`);
    seen.add(key);
    if (title !== undefined && typeof title !== 'string') wrong(`${file}: "title" must be a text`);
    if (rough !== undefined && typeof rough !== 'boolean') wrong(`${file}: "rough" must be true or false`);
    if (sizes !== undefined) {
      const ok = Array.isArray(sizes) && sizes.length > 0 && new Set(sizes).size === sizes.length && sizes.every((s) => BOTH.includes(s));
      if (!ok) wrong(`${file}: "sizes" must have "desktop", "phone" or both`);
    }
  }
  return plan;
}

/** Files whose path fits, relative to the folder, without hidden ones and links. */
export function filesIn(root: string, fits: RegExp, prefix = ''): string[] {
  return fs
    .readdirSync(path.join(root, prefix), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const rel = prefix + entry.name;
      if (!isInside(entry.name) || entry.name === 'node_modules' || rel === '_ds') return [];
      if (entry.isDirectory()) return filesIn(root, fits, `${rel}/`);
      return entry.isFile() && fits.test(rel) ? [rel] : [];
    });
}

function readIfFile(file: string): string | undefined {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes((err as NodeJS.ErrnoException).code ?? '')) return undefined;
    throw new ToolError(`${path.basename(file)} cannot be read. ${(err as Error).message}`);
  }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const titleOf = (html = ''): string | undefined =>
  /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1].trim().replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ENTITIES[name]) || undefined;
