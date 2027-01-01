import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { filesIn } from '../src/design.js';
import { addHelper } from '../src/effects.js';
import { addFont } from '../src/fonts.js';
import { addIcons } from '../src/icons.js';
import { designFolder } from './helpers.js';

const font = (style: string, weight: number) => `fonts {\n  name: "X"\n  style: "${style}"\n  weight: ${weight}\n}\n`;
const META: Record<string, string> = {
  'ofl/familjengrotesk': `name: "Familjen Grotesk"\n${font('normal', 400)}${font('italic', 400)}subsets: "latin"\nsubsets: "latin-ext"\nsubsets: "menu"\nsubsets: "vietnamese"\naxes {\n  tag: "wght"\n  min_value: 400.0\n  max_value: 700.0\n}\n`,
  'ofl/bebasneue': `name: "Bebas Neue"\n${font('normal', 400)}subsets: "latin"\nsubsets: "menu"\n`,
  'ofl/wide': `name: "Wide"\n${font('normal', 400)}subsets: "latin"\naxes {\n  tag: "wdth"\n  min_value: 75.0\n  max_value: 125.0\n}\naxes {\n  tag: "wght"\n  min_value: 100.0\n  max_value: 900.0\n}\n`,
  'ofl/molle': `name: "Molle"\n${font('italic', 400)}subsets: "latin"\nsubsets: "menu"\n`,
  'ufl/ubuntu': `name: "Ubuntu"\n${[300, 400, 500, 700].map((w) => font('normal', w) + font('italic', w)).join('')}subsets: "latin"\nsubsets: "arabic"\n`,
};
const face = (subset: string, style = 'normal') => `/* ${subset} */\n@font-face {\n  font-family: 'X';\n  font-style: ${style};\n  font-weight: 400 700;\n  src: url(https://fonts.gstatic.com/s/x/${subset}-${style}.woff2) format('woff2');\n  unicode-range: U+0;\n}\n`;

/** Google Fonts without a network. Keeps every address that was asked for. */
function google(asked: string[] = [], broken?: RegExp): typeof fetch {
  return (async (input: string) => {
    asked.push(input);
    if (broken?.test(input)) return new Response('', { status: 500 });
    const meta = /main\/(.+)\/METADATA\.pb$/.exec(input);
    if (meta) return META[meta[1]] ? new Response(META[meta[1]]) : new Response('', { status: 404 });
    if (input.includes('css2')) return new Response(['arabic', 'vietnamese', 'latin-ext', 'latin'].map((s) => face(s) + (input.includes('ital') ? face(s, 'italic') : '')).join(''));
    return new Response(input);
  }) as typeof fetch;
}

test('font: saves files, one CSS file with only local addresses, and the license', async (t) => {
  const dir = designFolder(t, {});
  const added = await addFont(dir, 'familjen grotesk', [], google());
  const files = ['assets/fonts/familjengrotesk.css', 'assets/fonts/familjengrotesk/OFL.txt', 'assets/fonts/familjengrotesk/latin-ext-normal-400-700.woff2', 'assets/fonts/familjengrotesk/latin-normal-400-700.woff2'];
  assert.deepEqual(filesIn(dir, /./).sort(), files.toSorted());
  assert.deepEqual(added.files.toSorted(), files.toSorted());
  const css = fs.readFileSync(path.join(dir, files[0]), 'utf8');
  assert.doesNotMatch(css, /https?:/);
  assert.match(css, /url\(familjengrotesk\/latin-normal-400-700\.woff2\)/);
  assert.deepEqual(added.use, ['@import url("assets/fonts/familjengrotesk.css");', 'font-family: "Familjen Grotesk";', 'font-weight: 400 to 700;']);
});

test('font: asks for the range or for its own weights, and sends nothing but the name', async (t) => {
  const asked: string[] = [];
  const dir = designFolder(t, {});
  await addFont(dir, 'Familjen Grotesk', ['italic'], google(asked));
  await addFont(dir, 'Bebas Neue', [], google(asked));
  await addFont(dir, 'Ubuntu', ['italic'], google(asked));
  assert.deepEqual(asked.filter((a) => a.includes('css2')).map((a) => a.split('family=')[1].split('&')[0]), [
    'Familjen+Grotesk:ital,wght@0,400..700;1,400..700',
    'Bebas+Neue:wght@400',
    'Ubuntu:ital,wght@0,300;0,400;0,500;0,700;1,300;1,400;1,500;1,700',
  ]);
  assert.ok(asked.every((a) => !a.includes('ds-designer') && !a.includes(path.basename(dir))));
});

test('font: other axes of a font are named, because only the weights are saved', async (t) => {
  assert.match((await addFont(designFolder(t, {}), 'Wide', [], google())).use.at(-1)!, /Only the weights are saved\. This font can also change: wdth/);
});

test('font: a font with only an italic style is saved without asking for it', async (t) => {
  const asked: string[] = [];
  const dir = designFolder(t, {});
  const added = await addFont(dir, 'Molle', [], google(asked));
  assert.match(asked.find((a) => a.includes('css2'))!, /family=Molle:ital,wght@1,400&/);
  assert.deepEqual(added.use, ['@import url("assets/fonts/molle.css");', 'font-family: "Molle";', 'font-weight: 400;', 'font-style: italic;']);
  assert.deepEqual(added.missing, []);
});

test('font: other letters are added and stay, unknown ones name what the font has', async (t) => {
  const dir = designFolder(t, {});
  assert.deepEqual((await addFont(dir, 'Ubuntu', ['arabic'], google())).missing, []);
  const second = await addFont(dir, 'Ubuntu', ['cyrillic'], google());
  assert.deepEqual(second.missing, ['letters "cyrillic". Ubuntu has: latin, arabic']);
  assert.match(fs.readFileSync(path.join(dir, 'assets/fonts/ubuntu.css'), 'utf8'), /\/\* arabic \*\//);
  assert.match((await addFont(dir, 'Bebas Neue', ['italic'], google())).missing[0], /no italic style/);
});

test('font: an unknown family or a broken download changes nothing', async (t) => {
  const dir = designFolder(t, {});
  assert.deepEqual(await addFont(dir, 'No Such Font', [], google()), { files: [], use: [], missing: ['No Such Font'] });
  assert.deepEqual((await addFont(dir, '../..', [], google())).missing, ['../..']);
  await assert.rejects(addFont(dir, 'Ubuntu', [], google([], /latin-ext-normal/)), /cannot be reached: it answered 500/);
  await assert.rejects(addFont(dir, 'Ubuntu', [], google([], /UFL\.txt/)), /cannot be reached/);
  assert.deepEqual(filesIn(dir, /./), []);
});

const iconify = (asked: string[] = []): typeof fetch =>
  (async (input: string) => {
    asked.push(input);
    return Response.json({
      width: 24,
      height: 24,
      icons: { menu: { body: '<path d="M1"/>' }, house: { body: '<path d="M2"/>' }, bad: { body: '<script>x</script>' }, wide: { body: '<g/>', width: 32 } },
      aliases: { home: { parent: 'house' }, turned: { parent: 'menu', rotate: 1 } },
    });
  }) as typeof fetch;

test('icon: icons go into one file, known ones stay, missing ones are named', async (t) => {
  const dir = designFolder(t, {});
  const first = await addIcons(dir, 'lucide', ['menu', 'home', 'turned', 'bad', 'none', 'Wrong Name'], iconify());
  assert.deepEqual(first.missing, ['turned', 'bad', 'none', 'Wrong Name']);
  assert.equal(first.use[0], '<svg width="24" height="24" aria-hidden="true"><use href="assets/icons.svg#menu"/></svg>');
  const asked: string[] = [];
  await addIcons(dir, 'lucide', ['menu', 'wide'], iconify(asked));
  assert.deepEqual(asked, ['https://api.iconify.design/lucide.json?icons=wide']);
  const svg = fs.readFileSync(path.join(dir, 'assets/icons.svg'), 'utf8');
  assert.deepEqual([...svg.matchAll(/<symbol id="(.+?)" viewBox="(.+?)"/g)].map((m) => [m[1], m[2]]), [['menu', '0 0 24 24'], ['home', '0 0 24 24'], ['wide', '0 0 32 24']]);
  assert.match(fs.readFileSync(path.join(dir, 'assets/icons-LICENSE.txt'), 'utf8'), /Lucide[\s\S]*ISC/);
});

test('icon: one set for a design, and unknown sets and too many icons are refused', async (t) => {
  const dir = designFolder(t, {});
  await addIcons(dir, 'lucide', ['menu'], iconify());
  await assert.rejects(addIcons(dir, 'tabler', ['menu'], iconify()), /has icons of "lucide"/);
  await assert.rejects(addIcons(dir, 'own', ['menu'], iconify()), /Unknown icon set/);
  await assert.rejects(addIcons(dir, 'lucide', Array(61).fill('menu'), iconify()), /At most 60/);
});

test('effect: the helper is saved once, and a changed one is not replaced', (t) => {
  const dir = designFolder(t, {}), file = path.join(dir, 'effects/play.js');
  assert.deepEqual(addHelper(dir, 'effect').files, ['effects/play.js']);
  const text = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, text.replaceAll('\r\n', '\n').replaceAll('\n', '\r\n'));
  const again = addHelper(dir, 'effect');
  assert.deepEqual(again.files, []);
  assert.match(again.use[0], /import \{ play \} from '\.\/play\.js'/);
  fs.writeFileSync(file, 'own');
  assert.throws(() => addHelper(dir, 'effect'), /was not changed/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'own');
});
