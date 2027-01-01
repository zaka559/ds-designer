import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { filesIn } from '../src/design.js';
import { guide } from '../src/guide.js';
import { SKILL } from '../src/setup.js';
import { BRIEFS, PACKAGE, readSkill, skillHash } from '../src/skills.js';

test('guide: short, and fits the task', () => {
  assert.ok(guide().length <= 6600, `${guide().length}`);
  assert.ok(guide({ phone: true }).length <= 7400, `${guide({ phone: true }).length}`);
  assert.doesNotMatch(guide(), /### mobile-native/);
  assert.match(guide({ phone: true }), /### mobile-native/);
  assert.match(guide(), /design-states/);
  for (const text of [guide(), guide({ phone: true }), guide({ rough: true })]) assert.match(text, /always in `design\/<name>\/` in the project folder/);
  assert.doesNotMatch(guide({ rough: true }), /design-states|emil-design-eng|design-motion-principles/);
  assert.doesNotMatch(guide(), /shader-glsl/);
  assert.match(guide({ rough: true }), /"rough": true/);
  for (const text of [guide(), guide({ phone: true }), guide({ rough: true }), SKILL]) assert.doesNotMatch(text, /penpot|ds-factory|critic|undefined/i);
});

test('skills: each one matches its fixed version and has a license', () => {
  const lock = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'skills.lock.json'), 'utf8')).skills;
  const names = Object.keys(lock), own = ['illustrations'];
  assert.deepEqual([...names, ...own].sort(), Object.keys(BRIEFS).sort());
  assert.deepEqual(fs.readdirSync(path.join(PACKAGE, 'skills')).sort(), Object.keys(BRIEFS).sort());
  for (const name of names) {
    assert.equal(skillHash(name), lock[name].treeHash, name);
    assert.ok(fs.readdirSync(path.join(PACKAGE, 'skills', name)).some((f) => f.startsWith('LICENSE')), name);
  }
});

test('skills: every file that a skill links to is there', () => {
  for (const file of filesIn(path.join(PACKAGE, 'skills'), /\.md$/)) {
    const skill = file.split('/')[0];
    for (const [, link] of fs.readFileSync(path.join(PACKAGE, 'skills', file), 'utf8').matchAll(/(?:\]\(|`)((?:workflows|references|scripts)\/[\w./-]+\.\w+|[\w-]+\.md)(?:#[^)]*)?[)`]/g)) {
      const places = [path.join(PACKAGE, 'skills', skill, link), path.join(PACKAGE, 'skills', path.dirname(file), link)];
      assert.ok(places.some((p) => fs.existsSync(p)), `${file}: ${link}`);
    }
  }
});

test('skills: the full text and other files can be read, and nothing outside', () => {
  assert.match(readSkill('better-layout'), /^---\r?\nname: better-layout/);
  assert.match(readSkill('better-layout/reporting.md'), /^# Reporting/);
  for (const ref of ['nothing', '../skills', 'better-layout/../mobile-native/SKILL.md', 'better-layout/none.md', 'constructor']) assert.throws(() => readSkill(ref), /Unknown skill|has no file/, ref);
});
