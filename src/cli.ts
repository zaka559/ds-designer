#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';
import { launchBrowser } from './browser.js';
import { checkAnswer, checkDesign } from './check.js';
import { readDesign } from './design.js';
import { addHelper, isHelper } from './effects.js';
import { addFont } from './fonts.js';
import { guide } from './guide.js';
import { addIcons, ICON_SETS } from './icons.js';
import { print, ToolError, type Answer } from './output.js';
import { startServer } from './server.js';
import { setup } from './setup.js';
import { BRIEFS, PACKAGE, readSkill } from './skills.js';

const HELP = `ds-designer shows, pictures and checks designs that are written in plain HTML.

  ds-designer serve <folder>                            Live view of the pages, on desktop and phone
  ds-designer check <folder> [page...]                  Takes pictures and finds mistakes
  ds-designer add <folder> font "<family>" [italic] [letters...]
  ds-designer add <folder> icon <name>... [--set <set>]
  ds-designer add <folder> effect                       A helper for a moving background, with its rules
  ds-designer add <folder> placeholder                  Calm scenes for photos that are still missing
  ds-designer add <folder> illustration                 Parts for illustrations of features, errors and empty screens
  ds-designer guide [--phone] [--rough]                 The short instructions for a designer
  ds-designer guide <skill>[/<file>]                    The full text of a design skill
  ds-designer setup [--yes] [--remove]                  Lets every chat know this tool, after asking
  ds-designer info                                      Version, browser, and what is missing

Options of serve:
  --port <n>             A fixed port. Without it, a free one is used.
  --wifi                 Also for phones in your network, with a key in the address.
                         The traffic is not encrypted: use it only in a network that you trust.
  --embed <origin>       Another program that may show the pages in a frame. Can be repeated.
  --until-stdin-closes   Ends together with the program that started it.

Options of check:
  --pictures <dir>       Saves each page as one picture.
  --parts <dir>          Saves each page in parts that a model can read.
                         Without both, the parts go to ".check" in the design folder.

Every command knows --json: one JSON object, for programs.
Exit codes: 0 fine, 1 the design has problems, 2 the tool could not work.`;

interface Command {
  options: ParseArgsOptionsConfig;
  run(args: string[], options: Record<string, unknown>): Promise<Answer>;
}

const COMMANDS: Record<string, Command> = {
  serve: {
    options: {
      port: { type: 'string' },
      wifi: { type: 'boolean' },
      embed: { type: 'string', multiple: true },
      'until-stdin-closes': { type: 'boolean' },
    },
    async run(args, options) {
      if (args.length !== 1) throw new ToolError('Name one folder: ds-designer serve <folder>');
      const port = options.port === undefined ? undefined : Number(options.port);
      if (port !== undefined && !(Number.isInteger(port) && port > 0 && port < 65536)) throw new ToolError('--port needs a number from 1 to 65535.');
      const server = await startServer(args[0], { port, wifi: options.wifi as boolean, embed: options.embed as string[] });
      if (options['until-stdin-closes']) {
        process.stdin.on('close', () => void server.close()).resume();
      }
      return {
        json: { address: server.address, wifi: server.wifi },
        text: server.wifi
          ? `Live view: ${server.address}\nOn a phone in your network: ${server.wifi}\nThe traffic is not encrypted: use this only in a network that you trust. Windows may ask once whether Node may use the network.`
          : `Live view: ${server.address}`,
      };
    },
  },
  check: {
    options: { pictures: { type: 'string' }, parts: { type: 'string' } },
    async run([folder, ...pages], options) {
      if (!folder) throw new ToolError('Name a folder: ds-designer check <folder> [page...]');
      return checkAnswer(await checkDesign(folder, { pages, pictures: options.pictures as string, parts: options.parts as string }));
    },
  },
  add: {
    options: { set: { type: 'string' } },
    async run([folder, kind, ...names], options) {
      if (!folder || (isHelper(kind) ? names.length : !names.length || !['font', 'icon'].includes(kind))) {
        throw new ToolError('Use: ds-designer add <folder> font "<family>" [italic] [letters...], or: ds-designer add <folder> icon <name>..., or: ds-designer add <folder> effect, or: ds-designer add <folder> illustration, or: ds-designer add <folder> placeholder');
      }
      const dir = path.resolve(folder);
      // A new design is fine, also the first one in a project: design/<name>. A wrong path is not.
      const above = path.dirname(dir);
      if (!fs.existsSync(above) && !(path.basename(above) === 'design' && fs.existsSync(path.dirname(above)))) throw new ToolError(`The folder "${folder}" does not exist.`);
      const added = isHelper(kind) ? addHelper(dir, kind) : kind === 'font' ? await addFont(dir, names[0], names.slice(1)) : await addIcons(dir, (options.set as string) ?? plannedIcons(dir) ?? 'lucide', names);
      const text = [
        ...(added.files.length ? [`Saved in ${dir}:`, ...added.files.map((f) => `- ${f}`)] : []),
        ...(added.use.length ? ['Use:', ...added.use] : []),
        ...(added.missing.length ? ['Not found:', ...added.missing.map((m) => `- ${m}`)] : []),
      ].join('\n');
      return { json: { ...added }, text, code: added.missing.length ? 1 : 0 };
    },
  },
  guide: {
    options: { phone: { type: 'boolean' }, rough: { type: 'boolean' }, 'style-guide': { type: 'boolean' }, '3d': { type: 'boolean' } },
    async run([skill], options) {
      for (const later of ['style-guide', '3d']) if (options[later]) throw new ToolError(`--${later} is not in this version.`);
      const text = skill ? readSkill(skill) : guide({ phone: options.phone as boolean, rough: options.rough as boolean });
      return { json: { text }, text };
    },
  },
  setup: {
    options: { yes: { type: 'boolean' }, remove: { type: 'boolean' } },
    run: (_args, options) => setup({ yes: options.yes as boolean, remove: options.remove as boolean }),
  },
  info: {
    options: {},
    async run() {
      const { version } = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'package.json'), 'utf8')) as { version: string };
      const missing: string[] = [];
      let browser: { name: string; version: string } | null = null;
      try {
        const found = await launchBrowser();
        browser = { name: found.name, version: found.browser.version() };
        await found.browser.close();
      } catch (err) {
        missing.push((err as Error).message);
      }
      const iconSets = Object.keys(ICON_SETS), skills = Object.keys(BRIEFS);
      const text = [
        `ds-designer ${version}`,
        `Browser for pictures: ${browser ? `${browser.name} ${browser.version}` : 'none'}`,
        `Icon sets: ${iconSets.join(', ')}`,
        `Skills: ${skills.join(', ')}`,
        ...missing,
      ].join('\n');
      return { json: { version, browser, iconSets, skills, missing }, text };
    },
  },
};

/** "icons" in the design.json of this folder or the one above it. */
function plannedIcons(dir: string): string | undefined {
  const root = [dir, path.dirname(dir)].find((d) => fs.existsSync(path.join(d, 'design.json')));
  return root && readDesign(root).icons;
}

const [name, ...rest] = process.argv.slice(2);
const asJson = rest.includes('--json');
try {
  if (name === undefined || name === 'help' || name === '--help') {
    print({ json: { text: HELP }, text: HELP }, asJson);
  } else if (name === '--version') {
    const { version } = JSON.parse(fs.readFileSync(path.join(PACKAGE, 'package.json'), 'utf8')) as { version: string };
    print({ json: { version }, text: version }, asJson);
  } else {
    if (!Object.hasOwn(COMMANDS, name)) throw new ToolError(`Unknown command "${name}". See: ds-designer help`);
    const { options, run } = COMMANDS[name];
    let parsed;
    try {
      parsed = parseArgs({ args: rest, options: { ...options, json: { type: 'boolean' } }, allowPositionals: true });
    } catch (err) {
      throw new ToolError((err as Error).message);
    }
    print(await run(parsed.positionals, parsed.values), asJson);
  }
} catch (err) {
  const text = err instanceof ToolError ? err.message : `Unexpected error: ${(err as Error).message}`;
  print({ json: { error: text }, text, code: 2 }, asJson);
}
