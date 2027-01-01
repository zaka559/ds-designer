import fs from 'node:fs';
import path from 'node:path';
import type { Added } from './icons.js';
import { ToolError } from './output.js';

const LIBRARY = 'https://raw.githubusercontent.com/google/fonts/main';
const LICENSES = { ofl: 'OFL.txt', apache: 'LICENSE.txt', ufl: 'UFL.txt' };
// Older browsers do not get woff2.
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
const ALWAYS = ['latin', 'latin-ext'];

/** Saves a font of Google Fonts with its license. Nothing is written before everything was loaded. */
export async function addFont(dir: string, family: string, extras: string[], get: typeof fetch = fetch): Promise<Added> {
  const load = async (url: string): Promise<Response | undefined> => {
    try {
      const res = await get(url, { headers: { 'user-agent': BROWSER }, signal: AbortSignal.timeout(20_000) });
      if (res.status === 404) return undefined;
      if (!res.ok) throw new Error(`it answered ${res.status}`);
      return res;
    } catch (err) {
      throw new ToolError(`${new URL(url).host} cannot be reached: ${(err as Error).message}`);
    }
  };
  const need = async (url: string): Promise<Response> => {
    const res = await load(url);
    if (!res) throw new ToolError(`${url} is missing. Nothing was saved.`);
    return res;
  };

  const slug = family.toLowerCase().replace(/[^a-z0-9]/g, '');
  let about: { home: string; license: string; text: string } | undefined;
  for (const [folder, license] of slug ? Object.entries(LICENSES) : []) {
    const home = `${LIBRARY}/${folder}/${slug}`;
    const res = await load(`${home}/METADATA.pb`);
    if (res) {
      about = { home, license, text: await res.text() };
      break;
    }
  }
  if (!about) return { files: [], use: [], missing: [family] };

  const { text } = about;
  const name = /^name: "([^"]+)"/m.exec(text)?.[1] ?? family;
  const letters = [...text.matchAll(/^subsets: "([^"]+)"/gm)].map((m) => m[1]).filter((s) => s !== 'menu');
  const styles = [...text.matchAll(/^fonts \{(.*?)^\}/gms)].map((m) => ({ italic: /style: "italic"/.test(m[1]), weight: Number(/weight: (\d+)/.exec(m[1])?.[1] ?? 400) }));
  const range = /^axes \{\s*tag: "wght"\s*min_value: ([\d.]+)\s*max_value: ([\d.]+)/m.exec(text);

  const others = [...text.matchAll(/^axes \{\s*tag: "(\w+)"/gm)].map((m) => m[1]).filter((tag) => tag !== 'wght');
  const italic = extras.includes('italic');
  const wanted = extras.filter((e) => e !== 'italic').map((e) => e.toLowerCase());
  const missing = wanted.filter((e) => !letters.includes(e)).map((e) => `letters "${e}". ${name} has: ${letters.join(', ')}`);
  const hasItalic = styles.some((s) => s.italic);
  if (italic && !hasItalic) missing.push(`italic. ${name} has no italic style`);

  const weights = (slanted: boolean): string[] =>
    range ? [`${Number(range[1])}..${Number(range[2])}`] : [...new Set(styles.filter((s) => s.italic === slanted).map((s) => s.weight))].sort((a, b) => a - b).map(String);
  const onlyItalic = hasItalic && styles.every((s) => s.italic);
  const upright = onlyItalic ? [] : weights(false);
  const axis = (italic && hasItalic) || onlyItalic ? `ital,wght@${[...upright.map((w) => `0,${w}`), ...weights(true).map((w) => `1,${w}`)].join(';')}` : `wght@${upright.join(';')}`;
  const css = await (await need(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replaceAll('%20', '+')}:${axis}&display=swap`)).text();

  // Chinese, Japanese and Korean fonts come in many numbered pieces instead of one with a name.
  const pieces = wanted.some((e) => /^(chinese|japanese|korean)/.test(e) && letters.includes(e));
  const keep = (subset: string): boolean => ALWAYS.includes(subset) || wanted.includes(subset) || (pieces && /^\[\d+\]$/.test(subset));
  const faces = [...css.matchAll(/\/\* (.+?) \*\/\s*(@font-face \{.*?\})/gs)].filter((m) => keep(m[1]));
  const files = new Map<string, Buffer>();
  const blocks: string[] = [];
  await Promise.all(
    faces.map(async ([, subset, face], i) => {
      const url = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/.exec(face)?.[1];
      if (!url) return;
      const style = /font-style: (\w+)/.exec(face)?.[1] ?? 'normal';
      const weight = /font-weight: ([\d ]+)/.exec(face)?.[1].trim().replace(' ', '-') ?? '400';
      const file = `${slug}/${subset.replace(/[[\]]/g, '')}-${style}-${weight}.woff2`;
      files.set(file, Buffer.from(await (await need(url)).arrayBuffer()));
      blocks[i] = `/* ${subset} */\n${face.replace(url, file)}`;
    }),
  );
  if (files.size === 0) throw new ToolError(`Google Fonts has no usable files for "${name}". Nothing was saved.`);
  const license = Buffer.from(await (await need(`${about.home}/${about.license}`)).arrayBuffer());

  const fonts = path.join(dir, 'assets', 'fonts');
  const sheet = path.join(fonts, `${slug}.css`);
  // Letters and styles that were added before stay.
  const before = fs.existsSync(sheet) ? [...fs.readFileSync(sheet, 'utf8').matchAll(/\/\* .+? \*\/\s*@font-face \{.*?\}/gs)].map((m) => m[0]) : [];
  fs.mkdirSync(path.join(fonts, slug), { recursive: true });
  for (const [file, data] of files) fs.writeFileSync(path.join(fonts, file), data);
  fs.writeFileSync(path.join(fonts, slug, about.license), license);
  fs.writeFileSync(sheet, `${[...new Set([...before, ...blocks.filter(Boolean)])].join('\n')}\n`);
  return {
    files: [`assets/fonts/${slug}.css`, `assets/fonts/${slug}/${about.license}`, ...[...files.keys()].sort().map((f) => `assets/fonts/${f}`)],
    use: [`@import url("assets/fonts/${slug}.css");`, `font-family: "${name}";`, `font-weight: ${range ? `${Number(range[1])} to ${Number(range[2])}` : weights(onlyItalic).join(', ')};`, ...(onlyItalic ? ['font-style: italic;'] : []), ...(others.length ? [`/* Only the weights are saved. This font can also change: ${others.join(', ')} */`] : [])],
    missing,
  };
}
