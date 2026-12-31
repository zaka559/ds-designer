import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { setup, SKILL } from '../src/setup.js';
import { designFolder } from './helpers.js';

const fileIn = (home: string) => path.join(home, '.claude', 'skills', 'ds-designer', 'SKILL.md');

test('setup: the skill is short and safe', () => {
  const [, about] = /^---\nname: ds-designer\ndescription: (.+)\n---\n/.exec(SKILL)!;
  // Every chat pays for the description, and only a chat that designs pays for the rest.
  assert.ok(about.length < 700, `${about.length}`);
  assert.ok(!about.includes(': ') && !about.includes(' #'), 'this would break the YAML');
  assert.ok(SKILL.length < 3000, `${SKILL.length}`);
  assert.match(SKILL, /Never use `npx`/);
});

test('setup: every command in the skill exists', () => {
  const help = spawnSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', 'help'], { encoding: 'utf8' }).stdout;
  const parts = [...SKILL.matchAll(/ds-designer ([a-z]+)([^`]*)/g)].filter(([all]) => SKILL.includes(`\`${all}\``));
  assert.ok(parts.length >= 4);
  for (const [, command, rest] of parts) {
    assert.ok(help.includes(`ds-designer ${command}`), command);
    for (const [option] of rest.matchAll(/--[a-z]+/g)) assert.ok(help.includes(option), option);
  }
});

test('setup: asks first, and a no changes nothing', async (t) => {
  const home = designFolder(t, {});
  let question = '';
  const no = await setup({ home, ask: async (q) => { question = q; return false; } });
  assert.equal(no.json.changed, false);
  assert.ok(question.includes(fileIn(home)) && question.includes(SKILL));
  assert.equal(fs.existsSync(path.join(home, '.claude')), false);
  assert.equal((await setup({ home, ask: async () => true })).json.changed, true);
  assert.equal(fs.readFileSync(fileIn(home), 'utf8'), SKILL);
});

test('setup: without a person it needs --yes, and a second run changes nothing', async (t) => {
  const home = designFolder(t, {});
  // node:test has no keyboard
  await assert.rejects(setup({ home, ask: undefined }), /Nothing was changed/);
  assert.equal(fs.existsSync(path.join(home, '.claude')), false);
  assert.equal((await setup({ home, yes: true })).json.changed, true);
  assert.equal((await setup({ home, yes: true })).json.changed, false);
});

test('setup: an older skill of this tool is renewed, a foreign one stays', async (t) => {
  const home = designFolder(t, {});
  await setup({ home, yes: true });
  fs.appendFileSync(fileIn(home), 'old');
  assert.equal((await setup({ home, yes: true })).json.changed, true);
  fs.writeFileSync(fileIn(home), 'mine');
  await assert.rejects(setup({ home, yes: true }), /is not from this tool/);
  await assert.rejects(setup({ home, yes: true, remove: true }), /is not from this tool/);
  assert.equal(fs.readFileSync(fileIn(home), 'utf8'), 'mine');
});

test('setup: --remove deletes only its own file', async (t) => {
  const home = designFolder(t, {});
  assert.equal((await setup({ home, yes: true, remove: true })).json.changed, false);
  await setup({ home, yes: true });
  fs.writeFileSync(path.join(path.dirname(fileIn(home)), 'own.md'), '');
  await setup({ home, yes: true, remove: true });
  assert.deepEqual(fs.readdirSync(path.dirname(fileIn(home))), ['own.md']);
});
