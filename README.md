# ds-designer

AI agents design websites, web apps and mobile apps as real HTML pages. You watch them live, on desktop and mobile.

- **Real pages:** HTML, CSS and JavaScript with working links. No account and no design program.
- **Checked:** it takes pictures and finds dead links, sideways scrolling, weak contrast and more.
- **Complete:** fonts, icons, moving backgrounds, illustrations and photo placeholders, in your brand color.
- **Any agent** that can run commands can use it.

## Install

You need [Node.js](https://nodejs.org) 24 or newer, and Edge or Chrome.

```sh
npm install -g https://github.com/zaka559/ds-designer/raw/main/release/ds-designer-0.6.1.tgz
ds-designer setup
```

`setup` tells Claude Code and OpenCode about the tool. It asks before it writes its one file.

- **Update:** install the newest file from [`release/`](release) and run `setup` again.
- **Remove:** `ds-designer setup --remove`, then `npm uninstall -g ds-designer`.
- Never use `npx ds-designer`. The tool is not on npm, so npx could load a foreign package.

## Use

Open a new chat in your project and say what you want:

```text
Design a shop for handmade lamps, with an empty cart screen and a 404 page. Our brand color is #b4491f.
```

The agent writes the pages to `design/<name>/`, gives you the address of the live view, and checks its own work. Say in the same chat what should change.

**Other agents:** put this into their instruction file, for example `AGENTS.md`:

```text
For design work, run "ds-designer guide" and follow it. Use the installed command, never npx.
```

**Photos** are never invented. Each one gets a placeholder in its final size, and `check` lists what is still missing.

## Commands

Your agent runs these. You can too.

| Command | What it does |
|---|---|
| `serve <folder>` | Live view, with export of the pages as pictures. `--wifi` also shows it on your phone. |
| `check <folder>` | Takes pictures and finds mistakes |
| `add <folder> font "<family>"` | A font from Google Fonts |
| `add <folder> icon <name>...` | Icons from Lucide, Phosphor, Tabler, Heroicons or Material Symbols |
| `add <folder> effect` | A moving background |
| `add <folder> illustration` | Illustrations for features, empty screens and errors |
| `add <folder> placeholder` | Scenes for photos that are still missing |
| `guide` | The instructions for the agent |
| `info` | Version, browser, and what is missing |

`ds-designer help` lists all options, `--json` and the exit codes.

## Use it with ds-factory

[ds-factory](https://github.com/zaka559/ds-factory) turns a design into finished code. It cannot start ds-designer by itself yet, so hand the design over:

1. Design in a chat until you like the pages.
2. Commit the design folder. ds-factory sees only committed files.
3. Write a `brief.md`: "Build it like the pages in `design/lamp-shop/`. Do not change that folder." Add the route of each page.
4. Run `npx ds-factory brief ./brief.md --type develop`, then `npx ds-factory run`.

## Privacy

- Only the names of fonts and icons leave your computer: to Google Fonts, GitHub and Iconify, and only when `add` runs.
- The live view is only for your computer. `--wifi` opens it to your network with a key, but without encryption.
- Designs cannot load from other sites or send anything to them.

Your agent still sends your requests to its own model provider.

## Development

```sh
npm install
npm run typecheck
npm test
npm pack --pack-destination release
```

For a release, raise the version in `package.json` and in the install command above. Never replace a file in `release/`.

## License

[MIT](LICENSE). Your designs are yours. Most skills in `skills/` come from other authors and keep their own licenses, see [`skills.lock.json`](skills.lock.json).
