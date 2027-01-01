import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { readDesign } from '../src/design.js';
import { designFolder, html } from './helpers.js';

const plan = (pages: unknown, more = {}): string => JSON.stringify({ version: 1, ...more, pages });

test('design: without design.json every HTML file is a page in both sizes', (t) => {
  const folder = designFolder(t, {
    'home.html': html('', 'Home &amp; more'),
    'T2/settings.html': '<p>no title</p>',
    '.check/old.html': '',
    'node_modules/x/index.html': '',
    'notes.md': '',
  });
  const design = readDesign(folder);
  assert.equal(design.name, 'Büro test');
  assert.equal(design.planned, false);
  assert.deepEqual(design.pages, [
    { file: 'home.html', title: 'Home & more', sizes: ['desktop', 'phone'], rough: false, exists: true, states: [] },
    { file: 'T2/settings.html', title: 'T2/settings', sizes: ['desktop', 'phone'], rough: false, exists: true, states: [] },
  ]);
});

test('design: design.json decides pages, titles and sizes, and a page may be missing', (t) => {
  const folder = designFolder(t, {
    'design.json': '\uFEFF' + plan([{ file: 'T1/home.html', title: 'Start', sizes: ['phone'], rough: true }, { file: 'later.html' }], { styles: 'T1', icons: 'tabler' }),
    'T1/home.html': html(''),
    'extra.html': html(''),
  });
  const design = readDesign(folder);
  assert.deepEqual([design.planned, design.styles, design.icons], [true, 'T1', 'tabler']);
  assert.deepEqual(design.pages, [
    { file: 'T1/home.html', title: 'Start', sizes: ['phone'], rough: true, exists: true, states: [] },
    { file: 'later.html', title: 'later', sizes: ['desktop', 'phone'], rough: false, exists: false, states: [] },
  ]);
});

test('design: a wrong design.json is refused with the reason', (t) => {
  const cases: Array<[string, RegExp]> = [
    ['{', /not valid JSON/],
    ['[]', /must be an object/],
    ['{"version":2}', /"version" must be 1/],
    [plan({}), /"pages" must be a list/],
    [plan([null]), /must be an object/],
    [plan([{ file: '../x.html' }]), /in the design folder/],
    [plan([{ file: '/x.html' }]), /in the design folder/],
    [plan([{ file: 'C:/x.html' }]), /in the design folder/],
    [plan([{ file: 'a\\x.html' }]), /in the design folder/],
    [plan([{ file: '_ds/x.html' }]), /in the design folder/],
    [plan([{ file: 'x.htm' }]), /in the design folder/],
    [plan([{ file: 'x.html' }, { file: 'X.html' }]), /listed twice/],
    [plan([{ file: 'x.html', sizes: ['tablet'] }]), /"sizes"/],
    [plan([{ file: 'x.html', sizes: [] }]), /"sizes"/],
    [plan([{ file: 'x.html', sizes: ['phone', 'phone'] }]), /"sizes"/],
    [plan([{ file: 'x.html', rough: 'yes' }]), /"rough"/],
    [plan([], { styles: '../T1' }), /"styles"/],
  ];
  for (const [text, reason] of cases) assert.throws(() => readDesign(designFolder(t, { 'design.json': text })), reason, text);
  assert.throws(() => readDesign('does/not/exist'), /does not exist/);
});

test('command: errors have exit code 2 and one JSON object with --json', async () => {
  const run = (...args: string[]) =>
    new Promise<{ status: unknown; stdout: string; stderr: string }>((resolve) => {
      execFile(process.execPath, ['--import', 'tsx', path.resolve('src/cli.ts'), ...args], (err, stdout, stderr) => resolve({ status: err?.code ?? 0, stdout, stderr }));
    });
  const wrong = [['nothing'], ['serve'], ['serve', 'does/not/exist'], ['serve', '.', '--port', 'x'], ['serve', '.', '--unknown'], ['serve', '.', '--embed', 'x']];
  const answers = await Promise.all(wrong.map((args) => run(...args, '--json')));
  for (const [i, answer] of answers.entries()) {
    assert.equal(answer.status, 2, wrong[i].join(' '));
    const json = JSON.parse(answer.stdout);
    assert.equal(json.format, 1);
    assert.equal(typeof json.error, 'string');
  }
  const plain = await run('nothing');
  assert.equal(plain.stdout, '');
  assert.match(plain.stderr, /Unknown command "nothing"/);
});

test('command: add makes the folder of a new design, but not one in a wrong place', (t) => {
  const project = designFolder(t, {});
  const add = (folder: string) => spawnSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', 'add', folder, 'placeholder'], { encoding: 'utf8' });
  assert.equal(add(path.join(project, 'design', 'shop')).status, 0);
  assert.ok(fs.existsSync(path.join(project, 'design', 'shop', 'assets', 'placeholders.svg')));
  assert.equal(add(path.join(project, 'wrong', 'shop')).status, 2);
});
