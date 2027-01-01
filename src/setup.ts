import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { ToolError, type Answer } from './output.js';

const MARK = '<!-- Written by "ds-designer setup". "ds-designer setup --remove" deletes it. -->';
export const SKILL = `---
name: ds-designer
description: Design websites, landing pages, web app screens and mobile app screens as real HTML pages that the user watches live. Use this whenever the user wants to see how something could look (design, redesign, mockup, wireframe, prototype, "show me ideas for the home page", "make an app UI", "a hero with an animated background", "an illustration for our empty cart or 404 page"), even when they name no tool, and also to change, check, show or export a design that is already in a design/ folder. Not for writing the UI in the project's own code such as React or Vue, and not when the user names another design tool such as Figma.
---

${MARK}

You write the pages. The installed command \`ds-designer\` shows them live, takes pictures, finds mistakes, and adds fonts, icons and a helper for moving backgrounds.

1. Look for \`design/*/\` in the project. When the request is about one of these designs, change its files instead of starting a new one.
2. Run \`ds-designer guide\` and follow it, in each new chat and also for a small change: it says where the files go and what \`check\` expects. Add \`--phone\` for a mobile app or a page that is made for phones, and \`--rough\` for quick first ideas. It has short versions of the design skills in it, so \`frontend-design\` and similar ones are not needed too.
3. Start \`ds-designer serve <folder>\` in the background as soon as the first page exists, and give the person the address. They want to watch, and to say early what should change.
4. Before you say that it is finished, run \`ds-designer check <folder>\`, correct the problems, and look at the pictures yourself. Then name the full path of the folder.

What people ask next:
- **An animated background,** such as moving gradients, light, glass, folds or floating spheres, also after a picture or link that shows the mood: \`ds-designer add <folder> effect\` saves a helper and prints how to do it. You write the picture yourself.
- **Illustrations** that explain a feature, or for empty screens, errors and 404, in the brand color: \`ds-designer add <folder> illustration\`.
- **Pictures of the pages:** the export button in the live view saves them in \`export/\` in the design. You can save them in another folder with \`ds-designer check <folder> --pictures <dir>\`.
- **On a real phone:** \`ds-designer serve <folder> --wifi\`. The traffic is not encrypted, so ask first whether they trust the network.
- **Build it in the project:** this is normal coding. Take layout, tokens, states and assets from the design and leave its folder as it is.

Never use \`npx\` for this tool: it is not on npm, so npx could load a foreign package. When the command is missing, tell the person that it is not installed and that https://github.com/zaka559/ds-designer says how. Do not install it or go on without it unless they agree.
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
