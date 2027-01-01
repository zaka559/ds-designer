# ds-designer

AI agents design websites, web apps and mobile apps as real HTML pages. You watch them live, on desktop and mobile.

![The live view: page pictures at the left, the page in view at the right](media/live-view.png)

- **Real pages.** Plain HTML, CSS and JavaScript with working links. No account, no design program, no build step.
- **Live view.** Pages reload when the agent saves. The page list marks what changed and shows what is still missing.
- **Checks.** The tool takes pictures and finds mistakes such as dead links, sideways scrolling and weak contrast.
- **Moving backgrounds.** Flowing light, glass or floating shapes, drawn by the agent for your design, with a still version for reduced motion.
- **Fonts and icons.** Saved in the design together with their licenses, so a design works without internet.
- **Any agent.** Everything is a command, so every agent that can run commands can use it. No MCP server is needed.

[Install](#install) · [Use it with an agent](#use-it-with-an-agent) · [Live view](#live-view) · [Commands](#commands) · [ds-factory](#use-it-with-ds-factory) · [Design folder](#the-design-folder) · [Privacy](#privacy-and-security)

## Install

You need [Node.js](https://nodejs.org) 24 or newer, and Edge, Chrome or Playwright's Chromium.

```sh
npm install -g https://github.com/zaka559/ds-designer/raw/main/release/ds-designer-0.6.1.tgz
ds-designer setup
ds-designer info
```

- `setup` tells your agents about the tool. It shows the file that it wants to write and asks first.
- `info` shows the version and the browser that was found.

ds-designer is not on the npm registry. Do not run `npx ds-designer`: npm could load a foreign package with that name.

**Update:** run the install command with the newer file name from [`release/`](release), then `ds-designer setup` again.

**Remove:** `ds-designer setup --remove`, then `npm uninstall -g ds-designer`.

## Use it with an agent

### Claude Code and OpenCode

After `ds-designer setup`, open a new chat in your project and ask:

```text
Design a landing page for a small tea room. Calm, dark green, one clear button to the menu.
```

The agent then does this:

1. It reads the instructions with `ds-designer guide`.
2. It creates `design/<name>/` in your project, for example `design/tea-shop/`.
3. It starts the live view and gives you the address.
4. It writes the pages, runs `check`, looks at the pictures and corrects mistakes.

Say what you want changed in the same chat. The live view follows.

`setup` writes one small file, `~/.claude/skills/ds-designer/SKILL.md`. Claude Code and OpenCode both read this folder.

### Other agents

Put this into the instruction file of your agent, for example `AGENTS.md`, or paste it into the chat:

```text
For design work, run "ds-designer guide" and follow it.
Use the installed command "ds-designer", never npx.
```

The agent must be able to run commands and write files. To judge its own design, its model must also see images.

### What to ask for

| You want | Ask for example |
|---|---|
| A website | "Design a home page and a price page for ..." |
| A mobile app | "Design a mobile app for ... with home, search and profile." Only the mobile view is shown. |
| Quick ideas first | "Show me three rough ideas for the first screen of ..." |
| An illustration | "Draw an empty cart screen in our brand color." |
| A change | "Make the headline smaller and move the button up." |
| Another folder | "Design it in `mockups/shop`." |

The agent does not draw photos or characters. It leaves a calm [placeholder](#add-placeholders-for-photos) in the final size, and you add the picture later.

## Live view

```sh
ds-designer serve design/tea-shop
```

Open the address that it prints. Stop it with Ctrl+C.

- **Page list:** small pictures of all pages. A blue dot marks a page that changed. Planned pages that are missing say "Not designed yet". States such as an empty cart stand below their page. Hide the list with the button at the top left or Ctrl+B.
- **Desktop and Mobile:** one at a time. Desktop fills the window. Mobile stands in a simple phone rim.
- **Export pictures:** see below.
- **Open alone:** the page in a tab of its own.
- **Toolbar:** hide it with the arrow at the top right. The small tab at the top edge brings it back.

### Export pictures

![The export window: choose pages by their picture](media/export.png)

Click the download icon, choose pages by their picture, and click Export. **All desktop** and **All mobile** choose every page in that size.

The pictures are saved in `export/` in the design folder, for example `design/tea-shop/export/home-desktop.png`. They are PNG files in full length, 1440 px wide for desktop and 390 px for mobile. You can import them into other design programs. A new export replaces older pictures with the same name and deletes nothing else.

### On a real phone

```sh
ds-designer serve design/tea-shop --wifi
```

This prints a second address with a key for phones in the same network. On a phone, the page has no rim. The traffic is not encrypted, so use it only in a network that you trust.

## Commands

| Command | What it does |
|---|---|
| [`serve <folder>`](#serve) | Shows the design live |
| [`check <folder> [page...]`](#check) | Takes pictures and finds mistakes |
| [`add <folder> font "<family>"`](#add-a-font) | Saves a font from Google Fonts |
| [`add <folder> icon <name>...`](#add-icons) | Saves icons from one free set |
| [`add <folder> effect`](#add-a-moving-background) | Saves a helper for a moving background |
| [`add <folder> placeholder`](#add-placeholders-for-photos) | Saves scenes for photos that are still missing |
| [`add <folder> illustration`](#add-an-illustration) | Saves parts for illustrations of features, errors and empty screens |
| [`guide`](#guide) | Prints the instructions for the agent |
| [`setup`](#setup) | Tells your agents about the tool |
| [`info`](#info) | Shows the version, the browser and what is missing |
| `help` | Lists all commands and options |

### serve

```sh
ds-designer serve design/tea-shop
ds-designer serve design/tea-shop --port 4400
```

| Option | Meaning |
|---|---|
| `--port <n>` | A fixed port. Without it, a free one is used. |
| `--wifi` | Also for phones in your network, with a key in the address |
| `--embed <origin>` | Another program may show the pages in a frame, for example `--embed http://localhost:4317`. Can be repeated. |
| `--until-stdin-closes` | Ends together with the program that started it |

### check

```sh
ds-designer check design/tea-shop
ds-designer check design/tea-shop home.html
ds-designer check design/tea-shop --pictures pictures
```

It opens each page in every planned size and also at 360 px width.

- **Problems** must be corrected: script errors, missing files, requests to other sites, dead links, sideways scrolling, empty pages, and pages that are missing or not in the plan.
- **Hints** can be wrong: weak contrast, cut-off text, small touch areas, uneven gaps, and boxes that scroll inside of the page and are not fully in the picture. Each page lists at most 12, with room for each size and kind, and says how many are left out. Words over a moving background are measured at several moments, which takes about two seconds more for each page.

| Option | Meaning |
|---|---|
| `--pictures <dir>` | Saves each page as one long picture |
| `--parts <dir>` | Saves each page in parts of at most 1800 px height, which a model can read |

Without both options, the parts go into `.check/` in the design folder. This folder is emptied at each check, and git ignores it.

An app screen that scrolls in a box, for example between a header and a tab bar, is shown in full length.

A check without problems does not mean that the design is good. Look at it.

### add a font

```sh
ds-designer add design/tea-shop font "Fraunces"
ds-designer add design/tea-shop font "Fraunces" italic
ds-designer add design/tea-shop font "Cairo" arabic
```

Saves the font and its license in `assets/fonts/` and prints the lines to use. Latin letters are always included. Name other letters after the font.

### add icons

```sh
ds-designer add design/tea-shop icon leaf clock map-pin
ds-designer add design/book-shop icon book --set phosphor
```

Saves the icons in `assets/icons.svg` and prints the lines to use. Sets: `lucide` (default), `phosphor`, `tabler`, `heroicons`, `material-symbols`. A design uses one set.

### add a moving background

```sh
ds-designer add design/tea-shop effect
```

Saves the helper `effects/play.js` and prints the rules for the agent. The agent writes the picture itself, so each design gets its own: flowing light, folds of glass, floating spheres behind a glass card. Describe what you want in the chat, or show a picture of the mood.

The helper runs one small shader without a library. It stands still with reduced motion and on slow devices, and pauses when nobody sees it. Without WebGL, the page shows its normal CSS background.

### add placeholders for photos

```sh
ds-designer add design/tea-shop placeholder
```

Saves calm scenes in your brand color for photos that you do not have yet: landscape, product, tall and hanging things, person, place, video and detail. Each place has the final size, so nothing moves when the photo comes, and a caption says which photo belongs there.

- **What is still missing:** `check` ends with a list of the empty places and their size on the page.
- **Hand over the sizes:** `class="show-sizes"` on the `body` turns every place into a frame with the size that the file needs.
- **Add a photo:** give it to the agent and name the place.

### add an illustration

```sh
ds-designer add design/tea-shop illustration
```

Saves two files with parts and prints the rules for the agent.

**Pictures that explain a feature:** parts such as tilted tiles, lines with flowing light, buttons, labels, windows, layers and maps. Each picture starts with a sentence, such as "the parcel goes from the shop to the house", and every line in it connects two parts.

**Small pictures for empty screens, errors, 404 and success:** windows, phones, folders, keys, signposts, a laptop with its plug out. Four looks: floating parts, two tones, desk scenes, and numbers cut into the floor.

One line in `tokens.css` colors all of them: `--brand: #0f9d63`. Dark and light sides, shadows and soft greys are calculated from it.

The pictures are SVG in the page, without a library. They are complete without movement. Show the agent a picture of the look you want, or name one: soft, line drawing, soft grey, arc or glass cards.

### guide

```sh
ds-designer guide
ds-designer guide --phone
ds-designer guide --rough
ds-designer guide better-layout
```

| Form | Meaning |
|---|---|
| `guide` | The instructions, with short versions of the design skills |
| `--phone` | Adds advice for mobile apps |
| `--rough` | For quick first ideas |
| `guide <skill>` | The full text of a skill: `ui-research`, `frontend-design`, `better-layout`, `emil-design-eng`, `design-motion-principles`, `shader-glsl`, `mobile-native`, `illustrations` |
| `guide <skill>/<file>` | One more file of a skill, for example `emil-design-eng/RECIPES.md` |

### setup

```sh
ds-designer setup
ds-designer setup --remove
```

Writes or deletes the skill file for Claude Code and OpenCode. It asks first. `--yes` skips the question. It never changes a file that is not its own.

### info

```sh
ds-designer info
```

Shows the version, the browser, the icon sets, the skills, and what is missing.

### For programs

Every command knows `--json` and then prints one JSON object. On an error, the object has `error`.

```sh
ds-designer check design/tea-shop visit.html --json
```

```json
{ "format": 1, "ok": false, "problems": [{ "page": "visit.html", "text": "is missing" }], "hints": [], "pictures": [] }
```

| Exit code | Meaning |
|---|---|
| 0 | Fine |
| 1 | The design has problems, or a font or icon was not found |
| 2 | The tool could not work, for example because there is no browser or the folder is unknown |

## Use it with ds-factory

[ds-factory](https://github.com/zaka559/ds-factory) leads UI work from the request to finished code, and you approve the steps. The two programs are separate:

| ds-designer | ds-factory |
|---|---|
| Makes and shows the design | Plans, builds, checks and delivers the code |
| Works on one design folder | Works on one project with jobs and approvals |
| Installed once on your computer | Installed in each project |

**ds-factory cannot start ds-designer by itself yet.** Its own design step works with design tools that have an MCP server, such as Penpot. A direct connection is planned. Until then, design first and hand over the finished pages:

1. **Design** in a normal chat, as described above, until you like the pages.
2. **Commit the design folder** to the base branch of ds-factory. Its agents work in a separate copy of your repository and see only committed files.

   ```sh
   git add design/tea-shop
   git commit -m "design: tea shop"
   ```

3. **Write a brief**, for example `brief.md`:

   ```md
   # Build the tea shop pages

   The look is decided. Build it like the pages in design/tea-shop/.

   - Pages: home.html is the route /, menu.html is the route /menu
   - Take colors, type sizes and spacing from tokens.css
   - Take fonts and icons from assets/
   - Take behavior and states from the pages: links, menus, focus, reduced motion
   - Match both sizes: desktop and mobile
   - Do not change files in design/
   ```

4. **Start a `develop` job.** This type is for work whose look is already decided, so ds-factory makes no design of its own.

   ```sh
   npx ds-factory brief ./brief.md --type develop
   npx ds-factory run
   ```

5. **Approve the plan.** Read it first: it must name your design folder.
6. **Compare the result** with the live view. In a `develop` job, ds-factory does not compare the finished pages with your design.

## The design folder

```text
design/tea-shop/
  home.html          one file for each screen
  menu.html
  tokens.css         colors, type sizes, spacing, motion
  components.css     buttons, cards, menus
  design.json        optional: order, titles and sizes
  assets/            fonts and icons with their licenses
  export/            pictures from the export button
  .check/            pictures of the last check
```

The agent writes the pages. The tool itself writes only to `assets/`, `export/` and `.check/`.

### design.json

```json
{
  "version": 1,
  "icons": "lucide",
  "pages": [
    { "file": "home.html", "title": "Home" },
    { "file": "app.html", "title": "App", "sizes": ["phone"] },
    { "file": "idea.html", "title": "Idea A", "sizes": ["desktop"], "rough": true }
  ]
}
```

| Field | Meaning |
|---|---|
| `version` | Always `1` |
| `icons` | The icon set of this design |
| `styles` | The folder of `tokens.css`, when it is not found by itself |
| `pages` | All pages in their order. A page without a file is shown as "Not designed yet". |
| `sizes` | `desktop`, `phone` or both. Without it, both. |
| `rough` | A first idea: only the first screen is checked |

Without `design.json`, the tool shows every HTML file in the folder.

### Marks in a page

| Mark | Meaning |
|---|---|
| `<meta name="design-states" content="menu-open">` | `home.html#menu-open` opens this state, and `check` takes a picture of it |
| `data-leaves="Login"` | This link leaves the design on purpose. `mailto:` and `tel:` links do not need it |
| `data-artwork="hero"` | A placeholder for a photo that you add later. `check` lists it |

## Privacy and security

- **What leaves your computer:** the names of fonts go to Google Fonts and its library on GitHub, and the names of icons go to Iconify. Nothing else is sent, and only when `add` runs.
- **The live view is only for this computer.** Other devices need `--wifi` and the key.
- **Designs cannot load from or send to other sites.** The live view blocks it, and `check` reports it.

This is about the tool. Your agent sends your requests to its own model provider.

## Problems

| What you see | What to do |
|---|---|
| `No browser was found` | Install Edge or Chrome |
| The agent does not know the tool | Run `ds-designer setup` and open a new chat |
| `... is not from this tool` | A file or folder with this name was there before. Move it, or name another folder. |
| A picture ends too early | Pictures end at 20,000 px height |

## Development

```sh
git clone https://github.com/zaka559/ds-designer.git
cd ds-designer
npm install
npm run typecheck
npm test
```

To release a version, raise `version` in `package.json`, change the file name in the install command above, build the package and commit it. Do not replace an existing file in `release/`.

```sh
npm pack --pack-destination release
```

## License

[MIT](LICENSE). Your designs are yours.

Most design skills in `skills/` come from other authors and keep their own licenses. `illustrations` is part of this project. [`skills.lock.json`](skills.lock.json) names the sources, the fixed versions, and what was left out or changed.
