import fs from 'node:fs';
import path from 'node:path';
import type { Added } from './icons.js';
import { ToolError } from './output.js';
import { BRIEFS, PACKAGE } from './skills.js';

const FILE = 'effects/play.js';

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

export function addEffect(dir: string): Added {
  const text = fs.readFileSync(path.join(PACKAGE, FILE), 'utf8'), target = path.join(dir, FILE);
  if (fs.existsSync(target)) {
    // Both can have the line ends of Windows.
    const same = fs.readFileSync(target, 'utf8').replaceAll('\r\n', '\n') === text.replaceAll('\r\n', '\n');
    if (!same) throw new ToolError(`${target} is different from the one of this version. It was not changed. Delete it first if you want the new one.`);
    return { files: [], use: [RULES], missing: [] };
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
  return { files: [FILE], use: [RULES], missing: [] };
}
