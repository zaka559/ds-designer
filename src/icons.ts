import fs from 'node:fs';
import path from 'node:path';
import { ToolError } from './output.js';

/** All free for commercial use. `prefix` is the name at Iconify, which has the SVG of every icon. */
export const ICON_SETS = {
  lucide: { title: 'Lucide', prefix: 'lucide', license: 'ISC', source: 'https://github.com/lucide-icons/lucide' },
  phosphor: { title: 'Phosphor', prefix: 'ph', license: 'MIT', source: 'https://github.com/phosphor-icons/core' },
  tabler: { title: 'Tabler', prefix: 'tabler', license: 'MIT', source: 'https://github.com/tabler/tabler-icons' },
  heroicons: { title: 'Heroicons', prefix: 'heroicons', license: 'MIT', source: 'https://github.com/tailwindlabs/heroicons' },
  'material-symbols': { title: 'Material Symbols', prefix: 'material-symbols', license: 'Apache-2.0', source: 'https://github.com/google/material-design-icons' },
} as const;
export type IconSet = keyof typeof ICON_SETS;

export interface Added {
  /** Written files, relative to the folder. */
  files: string[];
  /** Lines to put into the page. */
  use: string[];
  missing: string[];
}

interface IconifyIcon { body: string; width?: number; height?: number; left?: number; top?: number }
interface IconifyAnswer {
  icons?: Record<string, IconifyIcon>;
  aliases?: Record<string, { parent: string; rotate?: number; hFlip?: boolean; vFlip?: boolean }>;
  width?: number;
  height?: number;
}

const MAX_ICONS = 60;

/** Adds icons to assets/icons.svg. Known ones stay. */
export async function addIcons(dir: string, set: string, names: string[], get: typeof fetch = fetch): Promise<Added> {
  if (!Object.hasOwn(ICON_SETS, set)) throw new ToolError(`Unknown icon set "${set}". Sets: ${Object.keys(ICON_SETS).join(', ')}`);
  const { title, license, source } = ICON_SETS[set as IconSet];
  if (names.length > MAX_ICONS) throw new ToolError(`At most ${MAX_ICONS} icons at once.`);
  const file = path.join(dir, 'assets', 'icons.svg');
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const other = /data-set="([^"]+)"/.exec(old)?.[1];
  if (other && other !== set) throw new ToolError(`This folder has icons of "${other}". A design uses one set.`);

  const symbols = new Map([...old.matchAll(/<symbol id="([^"]+)".*?<\/symbol>/gs)].map((m) => [m[1], m[0]]));
  const found = await loadIcons(set as IconSet, names.filter((n) => !symbols.has(n)), get);
  for (const [name, symbol] of Object.entries(found)) symbols.set(name, symbol);
  const added = names.filter((n) => symbols.has(n));
  const missing = names.filter((n) => !symbols.has(n));
  if (Object.keys(found).length) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" data-set="${set}">\n${[...symbols.values()].join('\n')}\n</svg>\n`);
    fs.writeFileSync(path.join(dir, 'assets', 'icons-LICENSE.txt'), `The icons in icons.svg are from ${title}.\nLicense: ${license}\nSource and full license text: ${source}\n`);
  }
  return {
    files: Object.keys(found).length ? ['assets/icons.svg', 'assets/icons-LICENSE.txt'] : [],
    use: added.map((n) => `<svg width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#${n}"/></svg>`),
    missing,
  };
}

/** The symbol of each icon. A name that the set does not have is left out. */
async function loadIcons(set: IconSet, names: string[], get: typeof fetch): Promise<Record<string, string>> {
  const wanted = [...new Set(names)].filter((n) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(n));
  if (wanted.length === 0) return {};
  let data: IconifyAnswer;
  try {
    const res = await get(`https://api.iconify.design/${ICON_SETS[set].prefix}.json?icons=${wanted.join(',')}`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`it answered ${res.status}`);
    data = (await res.json()) as IconifyAnswer;
  } catch (err) {
    throw new ToolError(`The icon service cannot be reached: ${(err as Error).message}`);
  }
  const found: Record<string, string> = {};
  for (const name of wanted) {
    let key = name;
    for (let i = 0; i < 5 && !data.icons?.[key] && data.aliases?.[key]; i++) {
      const alias = data.aliases[key];
      if (alias.rotate || alias.hFlip || alias.vFlip) break; // a turned icon would come out wrong
      key = alias.parent;
    }
    const icon = data.icons?.[key];
    if (!icon || /<(script|foreignObject|image)\b|\son\w+\s*=|<\/?symbol|javascript:/i.test(icon.body)) continue;
    const box = [icon.left ?? 0, icon.top ?? 0, icon.width ?? data.width ?? 16, icon.height ?? data.height ?? 16].map(Number).join(' ');
    found[name] = `<symbol id="${name}" viewBox="${box}">${icon.body}</symbol>`;
  }
  return found;
}
