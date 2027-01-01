import fs from 'node:fs';
import path from 'node:path';
import type { Added } from './icons.js';
import { ToolError } from './output.js';
import { BRIEFS, PACKAGE, readSkill } from './skills.js';

/** Printed only for a design with a moving background, so that the guide stays short. */
const RULES = `<canvas class="moving" aria-hidden="true"></canvas>
<script type="module" src="effects/hero.js"></script>
.moving { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; pointer-events: none; } /* its parent: position: relative; isolation: isolate */

effects/hero.js, one file for each picture:
import { play } from './play.js';
play(document.querySelector('.moving'), \`void main() { vec2 p = (gl_FragCoord.xy - .5 * size) / size.y; gl_FragColor = vec4(vec3(.5 + .5 * sin(p.x * 4. + t * .3)), 1.); }\`, { still: 8 });

Rules:
- It must say something about this subject. One for a page, in one place. If it would fit any similar page, choose another picture or none.
- Take the simplest way that works. Shapes that move, turn or grow: CSS with transform and opacity, without this helper, and still inside @media (prefers-reduced-motion: reduce). Light, folds, liquid, glass or round bodies: a shader with this helper. Bodies such as spheres need no 3D library: calculate them in the shader.
- Slow and quiet: one movement takes 8 seconds or longer. Nothing flashes.
- The CSS background under the canvas has the same colors. It is what people see without WebGL.
- Choose "still" so that the picture looks finished. It is also what your pictures of the page show.
- Words stand on a calm part at every moment. Darken or lighten that part in the shader, on the phone too, where the words are often in another place. "check" measures several moments.
- Thin edges: make them at least 1.5 pixels soft, with smoothstep and size.y, or they look like stairs. Add a little noise against stripes in dark colors.
- Glass over the picture: give the text box as { panel: element } and write the scene as a function vec3 scene(vec2 p). Inside the panel, call it with a point that is bent near the edge, a little different for red, green and blue. The words stay real HTML.
- Clamp what goes into exp, pow and sqrt. A number out of range gives black spots, on some graphics cards only.
- Loops: at most 60 steps for each pixel.
- An original picture. A site that the person names shows the mood, not something to copy.

${BRIEFS['shader-glsl']}`;

const PLACEHOLDER = `<link rel="stylesheet" href="assets/placeholders.css">
<figure class="placeholder" data-artwork="hero">
  <svg aria-hidden="true"><use href="assets/placeholders.svg#landscape"/></svg>
  <figcaption data-size="1440 x 940">Photo: the path by the lake</figcaption>
</figure>

- Kinds: landscape, product, tall, hanging, person, place, video, detail. Take the one that is closest to the photo: tall for a thing that stands on the floor or a high place, hanging for a thing that comes from the ceiling. Two places side by side look better with two kinds.
- Give it the final size in the page: aspect-ratio, width and corners. Then nothing moves when the photo comes.
- data-artwork is a short name, a different one for each picture. "check" lists the places that are still empty, with their size on the page.
- The caption says exactly what the photo shows, so that somebody can take it. Under 200 px width it hides by itself.
- data-size is the size that the file needs: about twice the largest size on the page.
- All colors come from --brand in tokens.css.
- To hand over the sizes, put class="show-sizes" on the body: every place becomes a frame with its size.
- When the photo is there: an <img> with alt text in the same place, without data-artwork and without the caption.`;

const HELPERS = {
  placeholder: { files: { 'assets/placeholders.svg': 'skills/illustrations/placeholders.svg', 'assets/placeholders.css': 'skills/illustrations/placeholders.css' }, rules: () => PLACEHOLDER },
  effect: { files: { 'effects/play.js': 'effects/play.js' }, rules: () => RULES },
  illustration: { files: { 'illustrations/kit.mjs': 'skills/illustrations/kit.mjs', 'illustrations/spots.mjs': 'skills/illustrations/spots.mjs' }, rules: () => readSkill('illustrations').replace(/^---[\s\S]*?---\s*/, '') },
};
type Helper = keyof typeof HELPERS;
export const isHelper = (kind: string): kind is Helper => Object.hasOwn(HELPERS, kind);

export function addHelper(dir: string, kind: Helper): Added {
  const { files, rules } = HELPERS[kind];
  const missing = Object.entries(files).filter(([to, from]) => {
    const target = path.join(dir, to);
    if (!fs.existsSync(target)) return true;
    // Both can have the line ends of Windows.
    const [own, ours] = [target, path.join(PACKAGE, from)].map((file) => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
    if (own !== ours) throw new ToolError(`${target} is different from the one of this version. It was not changed. Delete it first if you want the new one.`);
    return false;
  });
  for (const [to, from] of missing) {
    fs.mkdirSync(path.dirname(path.join(dir, to)), { recursive: true });
    fs.copyFileSync(path.join(PACKAGE, from), path.join(dir, to));
  }
  return { files: missing.map(([to]) => to), use: [rules()], missing: [] };
}
