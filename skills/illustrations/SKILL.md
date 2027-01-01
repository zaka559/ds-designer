---
name: illustrations
description: Illustrations drawn from code as SVG, in the brand color. Moving pictures of product features (tiles, lines with flowing light, windows, layers, maps) for feature cards and heroes, and small pictures for empty screens, errors, 404, success and onboarding.
---

# Illustrations

Small pictures that explain a feature: what belongs together, where something goes, what happens next. They are drawn from simple parts, in SVG, and they move quietly.

Not for photos, people, mascots or detailed scenes. Those stay a placeholder.

**For an empty screen, an error, 404, a success or an onboarding step, read `ds-designer guide illustrations/spots.md` instead.** It has its own parts and rules.

## The brand color

Set it once, in `tokens.css`: `:root { --brand: #0f9d63; }`. All tones are calculated from it: dark and light sides, shadows, soft greys, the light in the lines, the signs. Use the same `--brand` for the buttons and for the icons of the page (they have `currentColor`), so that everything belongs together.

- `--brand-2`, `--brand-3`: the other two colors of the small illustrations, when the brand has them. Without them: a neighbour of the brand color, and a warm light.
- `--brand-on`: a dark color for the signs, when the brand color is light, such as yellow.
- Never write a color into a picture. Use the names of the parts, such as `main`, `second`, `pale`. Red only means that something failed.

## Start

`ds-designer add <folder> illustration` saves `illustrations/kit.mjs` and `illustrations/spots.mjs` in the design. Write a small script beside them and run it with Node after each change. The pages stay plain HTML.

```js
// illustrations/draw.mjs, run in the design folder: node illustrations/draw.mjs
import fs from 'node:fs';
import { bright, css, defs, floor, lines, pressed, put, route, script, star, svg, tokens, travel } from './kit.mjs';

const { tilt, plate } = floor();
const code = [150, 40], page = [330, 200];
const way = route([[150, 90], [150, 200], [280, 200]], 17); // from the middle of one side to the middle of another

const parts = svg(442, 395, tilt(lines([way])) + plate(code, { top: pressed('code-bold') }) + plate(page, { main: true, light: travel(way), top: bright((x, y) => star(x, y, 27)) }));

fs.writeFileSync('illustrations/kit.css', tokens + css);
put('index.html', { shared: defs, parts, script });
```

In the page: `<link rel="stylesheet" href="illustrations/kit.css">`, and a place for each: `<!-- picture: shared --><!-- /picture -->` once at the start of the body, `<!-- picture: parts --><!-- /picture -->` where the picture goes, `<!-- picture: script --><!-- /picture -->` at the end. Give `.art` a height, and the card `overflow: hidden`.

The signs come from `assets/icons.svg`: `ds-designer add <folder> icon --set phosphor code-bold`. Filled and bold ones read best at this size.

Parts of both files fit into one picture, for example a phone from `spots.mjs` with a line from `kit.mjs`: `spot(body, { cls: 'art' })`, with both style texts (`tokens + css` and `spotCss`) and both shared places (`defs` and `spotDefs`) in the page.

Full examples, with every part in use:
- `ds-designer guide illustrations/concepts.mjs`: layers of a payment, a city with a route, a week with a chosen time, guards around a centre.
- `ds-designer guide illustrations/styles.mjs`: the four other looks below.

## First the idea

1. Write one sentence with a verb: "Four files become one page." "The parcel goes from the shop to the house." If there is no verb, a picture does not help. Leave it out.
2. Name the parts of the sentence, three to six. Each becomes one shape. One of them is the main one. Only it has the strong color.
3. Name what goes from where to where. Only that becomes a line.
4. Choose how to show it:

| The sentence says | Picture |
|---|---|
| Several things make one thing | tiles on a tilted floor, or labels around a button |
| One thing goes to many | a button, lines that branch, pills |
| Something lies behind something | layers above each other |
| A way from here to there | a map with blocks and one route |
| A choice and its answer | a window, with a line from the choice to the answer |
| Something gets better | a window with a line that goes up |
| Something is protected | areas around a centre, guards connected to it |

5. Draw each card of a row with another picture. The look stays the same: same colors, same line, same light.

## Looks

Choose one for a whole page.

- **Soft** (the kit as it is): white, one blue, thin grey lines, short lights, plates with soft shadows.
- **Line drawing:** black lines of 1.1 px, white sheets, grey for what is far away, one color for one thing. Good for an app taken apart: the phone at the back, its sheets in front, small sheets that lie flat.
- **Soft grey:** everything has the color of the ground. Shapes rise by a light edge and a shadow. One strong button. Words in a typewriter font.
- **Arc:** round signs in a half circle, dashed curves that meet above one field.
- **Glass cards:** white cards, each with its own color in the shadow and in its line, around one shape with a soft blend of colors.

A picture that the person shows gives the look: how thick the lines are, how the shadows fall, how much is empty. Measure it: enlarge it, and read positions and thickness. Do not copy its arrangement, its words or the signs of companies. Find your own sentence for this product. Before you finish, put both side by side: if somebody would say "this is that picture, drawn again", change the arrangement.

## Rules

Lines
- A line connects two parts. A line that leads nowhere goes away. The only exception: it runs out of the picture, and this tells that there is more.
- It starts in the middle of a side and ends in the middle of a side. It never comes out at a corner or from under a shape by chance.
- It never crosses a word or another shape.
- One thickness in a picture, 1 to 1.5 px. Corners are round, 12 to 20 px.
- Several lines at one side keep the same distance from each other.

Background
- Areas only, in the lightest grey. Never lines, because people read every line as a connection.
- Less than you think. Cover it with a hand: if the picture still says the same, it is quiet enough.

Parts
- Draw everything that has a middle with `box(x, y, ...)`, from the same middle. A frame that is 2 px off is seen at once.
- Some signs do not stand in the middle of their own file. Measure them, and correct them in `OFF` in the kit.
- Shadows fall down, in a dark tone of the color, never in black.
- Words: at most three short ones in each shape. Real words of the product, no invented numbers.

## Movement

- The light shows the direction: from the parts into the main one, or from the main one out.
- There is never a moment without light. `lines()` does this: the next one enters when the last one leaves.
- The same speed on all lines. With `time`, all lights leave and arrive together: use it when one thing goes to many.
- What the light reaches answers: `glow()`, or `light: travel(way)` in `plate`, `hub` and `pill`.
- One more movement in each picture at most: a shape that floats 4 px, a bar that grows once, a check mark that draws itself.
- Nothing bounces, blinks fast or turns. Without movement (reduced motion) the picture is complete, and this is also what `check` shows.
- A picture that is not in view waits. `script` does this.

Two mistakes that look right in the code:
- Animate `stroke-dashoffset` only between two values with a unit: `calc(var(--a) * 1px)`. Without it the browser jumps, and the light seems to stand still.
- A shape with a length of zero gives `NaN` in the path, and a part of the line is missing. `check` does not report it. Search the page for `NaN`.

## Before you show it

1. `ds-designer check <folder>`, and open the pictures. Look at every line: where does it start, where does it end?
2. Look at the live page twice, one second apart. Every light must stand in another place.
3. On a phone: the main part and its lines are complete. Parts at the side may be cut, words may not. Use `svg(..., { fit: 'meet' })` when everything must be seen, or draw a second, narrow picture.
4. Say the sentence from step 1 to yourself while you look. If the picture does not say it, change the picture and not the words below it.
