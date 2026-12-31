import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { ToolError, type Answer } from './output.js';

const MARK = '<!-- Written by "ds-designer setup". "ds-designer setup --remove" deletes it. -->';
export const SKILL = `---
name: ds-designer
description: Design a website, landing page, web app or mobile app screen as real HTML pages, with a live view, pictures and checks. Use when the user asks to design, mock up, prototype or redesign a page or screen, and no other design tool is named.
---

${MARK}

1. Run \`ds-designer guide\` and follow it. Add \`--phone\` for a mobile app or a page that is made for phones, and \`--rough\` for quick first ideas.
2. The tool is the installed command \`ds-designer\`. Never use \`npx\` for it: npx could load a foreign package.
3. When the command is missing, tell the user that ds-designer is not installed, and ask how to go on.
`;

interface SetupOptions {
  yes?: boolean;
  remove?: boolean;
  home?: string;
  /** Undefined when nobody sits at the keyboard. */
  ask?: (question: string) => Promise<boolean>;
}

/** OpenCode reads this folder too, so one file is enough. */
export async function setup({ yes, remove, home = os.homedir(), ask = askPerson() }: SetupOptions = {}): Promise<Answer> {
  const file = path.join(home, '.claude', 'skills', 'ds-designer', 'SKILL.md');
  const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
  const answer = (changed: boolean, text: string): Answer => ({ json: { file, changed }, text });
  if (now !== undefined && !now.includes(MARK)) throw new ToolError(`${file} is not from this tool. It was not changed.`);
  if (remove ? now === undefined : now === SKILL) return answer(false, remove ? 'There is nothing to remove.' : `Already set up: ${file}`);

  const what = remove ? `This deletes ${file}` : `This writes ${file}\nClaude Code and OpenCode read it, so every chat knows when to use ds-designer:\n\n${SKILL}`;
  if (!yes) {
    if (!ask) throw new ToolError(`${what}\nNothing was changed. Run the command in a terminal, or add --yes after the person agreed.`);
    if (!(await ask(`${what}\nGo on? (y/n) `))) return answer(false, 'Nothing was changed.');
  }
  if (remove) {
    fs.rmSync(file);
    if (fs.readdirSync(path.dirname(file)).length === 0) fs.rmdirSync(path.dirname(file));
    return answer(true, `Deleted: ${file}`);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, SKILL);
  return answer(true, `Written: ${file}\nNew chats know ds-designer now.`);
}

function askPerson(): SetupOptions['ask'] {
  if (!process.stdin.isTTY) return undefined;
  return async (question) => {
    const lines = createInterface({ input: process.stdin, output: process.stderr });
    try {
      return /^y(es)?$/i.test((await lines.question(question)).trim());
    } finally {
      lines.close();
    }
  };
}
