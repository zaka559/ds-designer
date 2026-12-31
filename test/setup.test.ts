import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { setup, SKILL } from '../src/setup.js';
import { designFolder } from './helpers.js';

const fileIn = (home: string) => path.join(home, '.claude', 'skills', 'ds-designer', 'SKILL.md');

test('setup: the skill is short and safe', () => {
  assert.ok(SKILL.length < 1000, `${SKILL.length}`);
  assert.match(SKILL, /^---\nname: ds-designer\ndescription: .+\n---\n/);
  assert.match(SKILL, /Never use `npx`/);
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
