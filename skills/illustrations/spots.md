# Small illustrations

One small picture, 240 x 200, for an empty screen, an error, a success, a step of an onboarding or a list of features. Parts: `spots.mjs`. Examples: `ds-designer guide illustrations/states.mjs`, with 12 states, 404 and 500.

```js
// illustrations/states.mjs, run in the design folder: node illustrations/states.mjs
import fs from 'node:fs';
import { put } from './kit.mjs';
import { browser, diamond, disc, float, lens, rect, rows, spot, spotCss, spotDefs, stroke } from './spots.mjs';

const nothingFound = spot(disc(122, 98, 74) + diamond(28, 50, 11)
  + browser(40, 42, 150, 100, { body: rect(13, 9, 124, 14, 7, 'pale-2') + rows(13, 36, [60, 96, 78]) })
  + float(lens(158, 112, 23, { body: stroke('M150 112H166', 'main', 4) }), -2));

fs.writeFileSync('illustrations/spots.css', spotCss);
put('index.html', { spotDefs, nothingFound });
```

In the page: the link to `illustrations/spots.css`, `<!-- picture: spotDefs --><!-- /picture -->` once at the start of the body, and a place for each picture.

## The idea

1. Write what happened as a short scene with one thing that carries it. Not "error", but: "The page is a door, and the key is somewhere else." "The plug is out." "The page fell through the floor."
2. Find the thing that says it without words. Cover the heading: does the picture still say it? If not, choose another thing.
3. Use things of this product. An empty list of a bike shop shows a hook without a bike, not a folder.
4. Each picture of a set has another scene, in the same look. Two windows with another sign in front are one idea used twice.

An empty screen is a beginning, so the picture is friendly and shows the place for the first thing. An error is not funny for the person who has it: show what happened, calmly. Nobody cries, nothing burns. With money or lost data, keep it plain.

Never draw people or faces. Use what they use.

## Looks

One for the whole product: `spot(body, { look })`.

- `parts`: a pale thing on a soft circle, and one or two strong things that float in front of it. For most products.
- `two-tone`: pale shapes and white cards, and only the brand color. For calm tools with much content.
- `desk`: a soft cloud of color, a ground line, and things that stand on it. Warmer, for consumer products.
- `floor`: words as holes in the floor, with one thing in them. For a full page such as 404, not for a small place.

## What makes it look finished

- **Light comes from the top left,** everywhere. `solid`, `slab` and the ready things have it: a shine at the top left, a dark edge at the bottom. Never mirror it for the balance.
- **Strong things have thickness.** A flat shape without an edge looks like a sign and not like a thing.
- **Things that stand have a `pool`** below them. Without it they float.
- **One detail names the thing:** the label on the tray, the chip on the card, the keyhole in the door. Without it, it is a box.
- **One strong thing.** It has about a third of the picture. What is behind it is pale and has less detail.
- **Overlap clearly or keep a clear distance.** Two edges that only touch look like a mistake. Small things around it stay at least 8 away.
- **Around it: two to four small shapes,** in two sizes, on different heights. Leave them out in a small place.
- The picture fills 60 to 80 of 100 parts of the width, and nothing touches the edge.
- Corners, lines and shadows are the same in a whole set. Put the pictures side by side and look for the one that does not belong.

## Movement

One thing floats (`float`), or the main sign comes in once (`pop`), or dashes move along a way (`trail`). Not more than two of them. Errors move less than empty screens. Everything is complete without movement.

## In the page

- The picture helps, the words say it. Heading: what happened. Text: what to do now. One button that does it. Write no "Oops".
- Width 200 to 300 px in an app, up to 520 px on a full page. Below 160 px, use one sign of the icon set instead.
- The picture is hidden from screen readers (`aria-hidden`), because the heading says the same.
- A place that fills by itself, such as a list that loads, needs no picture.
