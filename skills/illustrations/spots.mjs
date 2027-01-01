// Parts for small flat illustrations: empty screens, errors, success, onboarding, feature lists.
// A picture is 240 x 200. Shapes take x, y, w, h from the top left. Round things and signs take their middle.
import { f, icon } from './kit.mjs';

export const c = (name) => `var(--s-${name})`;
export const spot = (body, { look = 'parts', w = 240, h = 200, cls = '' } = {}) => `<svg class="spot ${look} ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
export const rect = (x, y, w, h, r = 0, color = 'paper', more = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${c(color)}" ${more}/>`;
export const circle = (x, y, r, color = 'paper', more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c(color)}" ${more}/>`;
export const shape = (d, color, more = '') => `<path d="${d}" fill="${c(color)}" ${more}/>`;
export const stroke = (d, color, width = 2, more = '') => `<path d="${d}" fill="none" stroke="${c(color)}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
/** Light comes from the top left. The shine lies over any color: bright at the top left, darker at the bottom right. Once in each page. */
export const spotDefs = '<svg width="0" height="0" style="position:absolute;width:0" aria-hidden="true"><defs><linearGradient id="spot-shine" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#001a5c" stop-opacity="0"/><stop offset="1" stop-color="#001a5c" stop-opacity=".2"/></linearGradient></defs></svg>';
export const solid = (d, color, more = '') => shape(d, color, more) + `<path d="${d}" fill="url(#spot-shine)" ${more}/>`;
/** A strong shape with thickness: a dark edge below and a bright line at the top. */
export const slab = (x, y, w, h, r = 6, color = 'main', thick = 3.5) => rect(x, y + thick, w, h, r, `${color}-dark`) + rect(x, y, w, h, r, color) + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#spot-shine)"/><path d="M${x + r} ${y + 0.7}H${x + w - r}" stroke="#fff" stroke-opacity=".45" stroke-width="1.400" stroke-linecap="round"/>`;
/** The dark place where a thing touches the ground. Without it, things float. */
export const pool = (x, y, w, h = 3) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w / 2)}" ry="${h}" fill="${c('shade')}"/>`;
/** Stands above what is behind it. */
export const lift = (body) => `<g class="lift">${body}</g>`;
/** Floats a little. Different waits, so that parts do not move as one. */
export const float = (body, wait = 0) => `<g class="float" style="--wait:${wait}s">${body}</g>`;
/** Comes in once: the one thing that the picture is about. */
export const pop = (body, wait = 0.3) => `<g class="pop" style="--wait:${wait}s">${body}</g>`;
/** Lines of text. [[width, color], ...] */
export const rows = (x, y, list, { h = 4, gap = 9 } = {}) => list.map((row, i) => { const [w, color = 'pale-2'] = [row].flat(); return rect(x, y + i * gap, w, h, h / 2, color); }).join('');

// ---- Things

export const browser = (x, y, w, h, { bar = 'pale', dots = true, body = '', r = 6, top = 13 } = {}) => lift(rect(x, y + 3, w, h, r, 'pale-dark') + rect(x, y, w, h, r)
  + shape(`M${x} ${y + top}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + top}Z`, bar) + (dots ? [0, 1, 2].map((i) => circle(x + 9 + i * 8, y + top / 2, 2.2, 'paper')).join('') : '')
  + `<g transform="translate(${x} ${y + top})">${body}</g>`);
export const phone = (x, y, w, h, { body = '', frame = 'pale' } = {}) => lift(rect(x, y + 3, w, h, 11, `${frame}-dark`) + rect(x, y, w, h, 11, frame) + rect(x + 4, y + 4, w - 8, h - 8, 7.5) + shape(`M${x + w / 2 - 14} ${y + 3.5}h28v2a4 4 0 0 1 -4 4h-20a4 4 0 0 1 -4 -4Z`, frame) + `<g transform="translate(${x + 4} ${y + 4})">${body}</g>`);
export const laptop = (x, y, w, h, { body = '', color = 'main' } = {}) => rect(x, y, w, h, 7, `${color}-dark`) + rect(x + 4, y + 4, w - 8, h - 8, 4, color) + `<g transform="translate(${x + 4} ${y + 4})">${body}</g>` + shape(`M${x - 12} ${y + h}h${w + 24}v1.500a5 5 0 0 1 -5 5H${x - 7}a5 5 0 0 1 -5 -5Z`, `${color}-dark`) + rect(x + w / 2 - 13, y + h, 26, 2.6, 1.3, `${color}-light`);
/** Paper with a folded corner. */
export const sheet = (x, y, w, h, { color = 'paper', fold = 'pale-2', cut = 13, r = 5, body = '' } = {}) => shape(`M${x + r} ${y}H${x + w - cut}L${x + w} ${y + cut}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`, color) + shape(`M${x + w - cut} ${y}V${y + cut - 3}a3 3 0 0 0 3 3H${x + w}Z`, fold) + `<g transform="translate(${x} ${y})">${body}</g>`;
export const folder = (x, y, w, h, { back = 'pale', front = 'main', inside = '' } = {}) => shape(`M${x} ${y + 6}a6 6 0 0 1 6 -6h${f(w * 0.3)}l8 9H${x + w - 6}a6 6 0 0 1 6 6V${y + h - 8}H${x}Z`, back) + inside + lift(solid(`M${x - 5} ${f(y + h * 0.36)}a5 5 0 0 1 5 -5H${x + w}a5 5 0 0 1 5 5L${x + w - 1} ${y + h - 5}a6 6 0 0 1 -6 5H${x + 7}a6 6 0 0 1 -6 -5Z`, front));
/** A message. tail: the corner that points to the speaker. */
export const bubble = (x, y, w, h, { color = 'main', tail = 'left', lines = [0.8, 0.62, 0.36] } = {}) => lift(shape(tail === 'left' ? `M${x + 8} ${y + h}v11l11 -10Z` : `M${x + w - 8} ${y + h}v11l-11 -10Z`, `${color}-dark`) + slab(x, y, w, h, 4, color, 2.5) + lines.map((part, i) => rect(x + 8, y + 9 + i * 8, (w - 16) * part, 2.6, 1.3, color === 'paper' ? 'pale' : 'on')).join(''));
/** A round sign. */
export const badge = (x, y, r, sign, { color = 'main', size = r * 1.05, on = 'on' } = {}) => lift(circle(x, y + 1, r + 2, 'paper') + circle(x, y + 2, r, `${color}-dark`) + `<g data-center>${circle(x, y, r, color)}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#spot-shine)"/>${icon(sign, x, y, f(size), c(on))}</g>`);
export const tile = (x, y, w, h, { color = 'paper', r = 5, body = '' } = {}) => lift(rect(x, y, w, h, r, color) + `<g transform="translate(${x} ${y})">${body}</g>`);
export const shield = (x, y, s, sign, { color = 'main' } = {}) => { const side = (k) => `C${f(x + k * s * 0.3)} ${f(y - s * 0.78)} ${f(x + k * s * 0.6)} ${f(y - s * 0.7)} ${f(x + k * s * 0.88)} ${f(y - s * 0.7)}V${f(y + s * 0.02)}C${f(x + k * s * 0.88)} ${f(y + s * 0.6)} ${f(x + k * s * 0.42)} ${f(y + s * 0.92)} ${x} ${f(y + s * 1.1)}`, half = (k) => `M${x} ${y - s}${side(k)}Z`; return lift(`<g transform="translate(0 3.500)">${shape(half(1) + half(-1), `${color}-dark`)}</g>` + shape(half(-1) + half(1), color) + shape(half(1), `${color}-dark`, 'opacity=".45"') + icon(sign, x, y, f(s * 0.92), c('on'))); };
/** The tip stands at x, y. */
export const pin = (x, y, s, { color = 'main', hole = 'on' } = {}) => solid(`M${x} ${y}C${f(x - s * 0.1)} ${f(y - s * 0.34)} ${f(x - s * 0.5)} ${f(y - s * 0.52)} ${f(x - s * 0.5)} ${f(y - s * 0.92)}A${f(s * 0.5)} ${f(s * 0.5)} 0 0 1 ${f(x + s * 0.5)} ${f(y - s * 0.92)}C${f(x + s * 0.5)} ${f(y - s * 0.52)} ${f(x + s * 0.1)} ${f(y - s * 0.34)} ${x} ${y}Z`, color) + circle(x, y - s * 0.92, s * 0.2, hole);
export const lens = (x, y, s, { color = 'main', body = '' } = {}) => lift(stroke(`M${f(x + s * 0.8)} ${f(y + s * 0.8)}L${f(x + s * 1.5)} ${f(y + s * 1.5)}`, `${color}-dark`, f(s * 0.36)) + `<circle cx="${x}" cy="${y}" r="${s}" fill="${c('glass')}" stroke="${c(color)}" stroke-width="${f(s * 0.24)}"/>${body}${stroke(`M${f(x - s * 0.58)} ${f(y - s * 0.2)}A${f(s * 0.62)} ${f(s * 0.62)} 0 0 1 ${f(x - s * 0.1)} ${f(y - s * 0.6)}`, 'on', f(s * 0.12))}`);
export const cursor = (x, y, s, { color = 'main' } = {}) => lift(shape(`M${x} ${y}L${f(x + s)} ${f(y + s * 0.42)}L${f(x + s * 0.52)} ${f(y + s * 0.56)}L${f(x + s * 0.36)} ${f(y + s * 1.04)}Z`, color, `stroke="${c('on')}" stroke-width="1.600" stroke-linejoin="round"`));
export const cloud = (x, y, s, color = 'pale') => `<g fill="${c(color)}"><circle cx="${f(x - s * 0.5)}" cy="${f(y + s * 0.12)}" r="${f(s * 0.34)}"/><circle cx="${f(x - s * 0.05)}" cy="${f(y - s * 0.16)}" r="${f(s * 0.48)}"/><circle cx="${f(x + s * 0.48)}" cy="${f(y + s * 0.08)}" r="${f(s * 0.38)}"/><rect x="${f(x - s * 0.5)}" y="${f(y + s * 0.02)}" width="${f(s)}" height="${f(s * 0.44)}"/></g>`;
export const photo = (x, y, w, h, { back = 'pale-2', hill = 'paper' } = {}) => rect(x, y, w, h, 3, back) + circle(x + w * 0.72, y + h * 0.28, h * 0.11, hill) + shape(`M${x} ${f(y + h * 0.86)}L${f(x + w * 0.32)} ${f(y + h * 0.42)}L${f(x + w * 0.6)} ${f(y + h * 0.8)}L${f(x + w * 0.76)} ${f(y + h * 0.6)}L${x + w} ${f(y + h * 0.88)}V${y + h - 3}a3 3 0 0 1 -3 3H${x + 3}a3 3 0 0 1 -3 -3Z`, hill);
/** values from 0 to 1. ghost: an empty chart, as dashes. */
export const chart = (x, y, w, h, values, { color = 'main', ghost = false } = {}) => { const p = values.map((v, i) => [f(x + (w * i) / (values.length - 1)), f(y + h - v * h)]), d = p.map((q, i) => `${i ? 'L' : 'M'}${q.join(' ')}`).join(''); return ghost ? stroke(d, 'pale', 2, 'stroke-dasharray="1 5"') : shape(`${d}V${y + h}H${x}Z`, color, 'opacity=".14"') + stroke(d, color, 2) + p.map(([a, b]) => circle(a, b, 2.6, color)).join(''); };

export const keyhole = (x, y, s, color = 'main-dark') => circle(x, y - s * 0.28, s * 0.42, color) + shape(`M${f(x - s * 0.16)} ${y}H${f(x + s * 0.16)}L${f(x + s * 0.34)} ${f(y + s * 0.8)}H${f(x - s * 0.34)}Z`, color);
export const key = (x, y, s, { color = 'second', turn = -35 } = {}) => lift(`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><g transform="translate(0 .14)" style="stroke:${c(`${color}-dark`)}" fill="none" stroke-width=".34" stroke-linecap="round" stroke-linejoin="round"><circle cx="-1" r=".62"/><path d="M-.38 0H1.700V.52M1.050 0V.42"/></g><g style="stroke:${c(color)}" fill="none" stroke-width=".34" stroke-linecap="round" stroke-linejoin="round"><circle cx="-1" r=".62"/><path d="M-.38 0H1.700V.52M1.050 0V.42"/></g></g>`);
/** Its tip stands at x, y. */
export const pencil = (x, y, len, turn = 40) => lift(`<g transform="translate(${x} ${y}) rotate(${turn})">${shape('M0 0L-5 -13H5Z', 'paper')}${shape('M0 0L-1.900 -5H1.900Z', 'ink')}${rect(-5, -13 - len, 5, len, 0, 'main')}${rect(0, -13 - len, 5, len, 0, 'main-dark')}${rect(-5, -17 - len, 10, 4, 0, 'pale')}${rect(-5, -24 - len, 10, 8, 2.5, 'warm')}</g>`);
/** x, y is the far corner of its top. ghost: only its place. */
export const cube = (x, y, s, { color = 'main', ghost = false } = {}) => { const w = f(s * 0.866), h = f(s / 2); return ghost ? `<path d="M${x} ${y}l${w} ${h}v${s}l${-w} ${h}l${-w} ${-h}v${-s}ZM${x - w} ${y + h}l${w} ${h}l${w} ${-h}M${x} ${y + s}v${s}" fill="none" stroke="${c('pale')}" stroke-width="1.800" stroke-dasharray="4 4.500" stroke-linejoin="round"/>` : shape(`M${x} ${y}l${w} ${h}l${-w} ${h}l${-w} ${-h}Z`, `${color}-light`) + shape(`M${x - w} ${y + h}l${w} ${h}v${s}l${-w} ${-h}Z`, color) + shape(`M${x + w} ${y + h}l${-w} ${h}v${s}l${w} ${-h}Z`, `${color}-dark`) + stroke(`M${x - w} ${y + h}l${w} ${h}l${w} ${-h}`, 'on', 1, 'opacity=".55"'); };
/** A board of a signpost. way: 1 points right, -1 left. */
export const board = (x, y, w, h, way = 1, color = 'pale') => { const d = (dy) => `M${x} ${y + dy}h${way * w}l${way * h * 0.55} ${h / 2}l${-way * h * 0.55} ${h / 2}h${-way * w}Z`; return lift(shape(d(3), `${color}-dark`) + solid(d(0), color)); };
export const barrier = (x, y, w, h = 17) => rect(x + 12, y + 4, 5, 44, 1.5, 'main-dark') + rect(x + w - 17, y + 4, 5, 44, 1.5, 'main-dark') + lift(slab(x, y, w, h, 3, 'paper', 3) + Array.from({ length: Math.floor((w - 12) / 22) }, (_, i) => shape(`M${x + 8 + i * 22} ${y + h}l9 ${-h}h10l-9 ${h}Z`, 'warm')).join('')) + [x + 14.5, x + w - 14.5].map((a) => circle(a, y - 5, 5, 'warm') + circle(a - 1.5, y - 6.5, 1.5, 'on', 'opacity=".8"') + rect(a - 4, y - 2, 8, 3, 1, 'main-dark')).join('');
export const cone = (x, y) => solid(`M${x - 3} ${y - 30}h6l9 27h-24Z`, 'warm') + shape(`M${x - 6.200} ${y - 20}h12.400l2.700 8h-17.800Z`, 'on') + rect(x - 16, y - 4, 32, 4, 1.5, 'warm-dark');

// ---- Around it

export const diamond = (x, y, s, color = 'second', o = 0.3) => `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="1" transform="rotate(45 ${x} ${y})" fill="${c(color)}" opacity="${o}"/>`;
export const spark = (x, y, s, color = 'second', o = 1) => shape(`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`, color, `opacity="${o}"`);
export const disc = (x, y, r, o = 1) => circle(x, y, r, 'back', `opacity="${o}"`);
/** A soft cloud of color that holds a scene together. */
export const blob = (n = 0) => shape(['M30 150C14 120 34 96 38 70C44 34 74 18 108 26C136 32 148 46 170 50C204 56 206 88 210 112C214 134 226 140 222 152Z', 'M22 152C10 132 30 112 30 88C30 58 54 40 84 44C104 46 112 22 146 24C184 26 196 54 200 84C204 110 228 124 220 152Z'][n], 'back');
export const ground = (y = 152, x = 20, x2 = 222) => stroke(`M${x} ${y}H${x2}`, 'main-light', 2);
/** A dashed way. Its dashes move in the direction of the path. */
export const trail = (d, color = 'pale') => `<path class="trail" d="${d}" style="stroke:${c(color)}"/>`;
export const plane = (x, y, s, { color = 'warm', turn = 0 } = {}) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${shape('M-1 -.1L1 -.74L-.28 .24Z', color)}${shape('M-.28 .24L1 -.74L.42 .74Z', `${color}-dark`)}${shape('M-.28 .24L-.2 .76L.06 .44Z', `${color}-dark`, 'opacity=".7"')}</g>`;
export const mug = (x, y) => stroke(`M${x + 7} ${y - 12}h3a3.500 3.500 0 0 1 0 7h-3`, 'main-dark', 2) + shape(`M${x - 7} ${y - 15}h14v10a4 4 0 0 1 -4 4h-6a4 4 0 0 1 -4 -4Z`, 'main-dark') + `<g class="steam">${stroke(`M${x - 3} ${y - 19}c-2 -3 2 -4 0 -7M${x + 3} ${y - 19}c-2 -3 2 -4 0 -7`, 'pale', 1.5)}</g>`;

// ---- Cut into the floor: words as holes

const right = [0.866, 0.46], down = [-0.866, 0.46];
const SIGNS = {
  0: [[0, 0], [4, 0], [4, 5], [0, 5]], 3: [[0, 0], [3, 0], [3, 5], [0, 5], [0, 4], [2, 4], [2, 3], [0, 3], [0, 2], [2, 2], [2, 1], [0, 1]], 4: [[0, 0], [1, 0], [1, 2], [2, 2], [2, 0], [3, 0], [3, 5], [2, 5], [2, 3], [0, 3]], 5: [[0, 0], [3, 0], [3, 1], [1, 1], [1, 2], [3, 2], [3, 5], [0, 5], [0, 4], [2, 4], [2, 3], [0, 3]],
};
/** A hole with the corners of SIGNS. x, y is its corner at the top, s the size of a square, deep how far down it goes. */
export function hole(sign, x, y, s, { deep = 15, id = `hole-${sign}-${Math.round(x)}-${Math.round(y)}` } = {}) {
  const at = ([i, j]) => [f(x + (i * right[0] + j * down[0]) * s), f(y + (i * right[1] + j * down[1]) * s)], p = SIGNS[sign].map(at), line = p.map((q) => q.join(' ')).join('L');
  // Seen from the front, only walls at the far side show. The others are hidden by the floor. Near ones are painted last.
  const walls = SIGNS[sign].map((a, i) => [a, SIGNS[sign][(i + 1) % SIGNS[sign].length]]).sort(([a, b], [a2, b2]) => a[0] + a[1] + b[0] + b[1] - a2[0] - a2[1] - b2[0] - b2[1]).map(([a, b]) => { const across = a[1] === b[1], far = across ? b[0] > a[0] : b[1] < a[1]; if (!far) return ''; const [[ax, ay], [bx, by]] = [at(a), at(b)]; return shape(`M${ax} ${ay}L${bx} ${by}V${f(by + deep)}L${ax} ${f(ay + deep)}Z`, across ? 'wall-light' : 'wall'); }).join('');
  return `<clipPath id="${id}"><path d="M${line}Z"/></clipPath><g clip-path="url(#${id})">${shape(`M${line}Z`, 'deep')}${walls}</g>`;
}
/** Lays something flat on the floor, or lets it stand there. */
export const onFloor = (x, y, body) => `<g transform="matrix(${right} ${down} ${f(x)} ${f(y)})">${body}</g>`;
export const upright = (x, y, body) => `<g transform="matrix(${right} 0 1 ${f(x)} ${f(y)})">${body}</g>`;
/** How much to the right and down one step on the floor goes. */
export const step = (i, j, s) => [(i * right[0] + j * down[0]) * s, (i * right[1] + j * down[1]) * s];

/**
 * The colors and movements. Every tone comes from --brand, so set it once in tokens.css.
 * --brand-2 and --brand-3 are the other two colors. Without them they are calculated: a neighbour of the brand color and its opposite.
 * --brand-on: the color of signs on the brand color. Set a dark one when the brand color is light, such as yellow.
 */
export const spotCss = `
.spot {
  --s-main: var(--brand, #1d68f6); --s-main-dark: oklch(from var(--s-main) calc(l * .76) calc(c * .94) h); --s-main-light: color-mix(in oklab, var(--s-main) 62%, #fff);
  --s-second: var(--brand-2, oklch(from var(--s-main) .75 .125 calc(h - 68))); --s-second-dark: oklch(from var(--s-second) calc(l * .8) c h); --s-second-light: color-mix(in oklab, var(--s-second) 60%, #fff);
  --s-warm: var(--brand-3, oklch(from var(--s-main) .78 .165 calc(h + 168))); --s-warm-dark: oklch(from var(--s-warm) calc(l * .87) c calc(h - 8)); --s-alert: #f4533d; --s-alert-dark: #c93622;
  --s-pale: color-mix(in oklab, var(--s-main) 11%, #d6dae2); --s-pale-dark: color-mix(in oklab, var(--s-main) 17%, #b9bfca); --s-pale-2: color-mix(in oklab, var(--s-main) 6%, #eaecf0); --s-back: color-mix(in oklab, var(--s-main) 7%, #fbfbfc);
  --s-paper: #ffffff; --s-paper-dark: var(--s-pale); --s-on: var(--brand-on, #ffffff); --s-glass: #ffffffb8; --s-ink: color-mix(in oklab, var(--s-main) 18%, #14181f); --s-shade: color-mix(in oklab, color-mix(in oklab, var(--s-main) 45%, #2a3040) 18%, transparent);
  --s-wall: oklch(from var(--s-main) calc(l * .93) c h); --s-wall-light: color-mix(in oklab, var(--s-main) 66%, #fff); --s-deep: oklch(from var(--s-main) calc(l * .64) calc(c * .82) h);
  display: block; width: 100%; overflow: visible;
  /* Two shadows: a tight one where it touches, a wide one below. */
  .lift { filter: drop-shadow(0 1px 1.5px var(--s-shade)) drop-shadow(0 7px 8px var(--s-shade)); }
  .trail { fill: none; stroke-width: 1.6; stroke-dasharray: 4 5; stroke-linecap: round; }
  @media (prefers-reduced-motion: no-preference) {
    .float { animation: spot-float 6s ease-in-out var(--wait) infinite; }
    .pop { transform-box: fill-box; transform-origin: center; animation: spot-pop .5s cubic-bezier(.2, .9, .3, 1.2) var(--wait) backwards; }
    .trail { animation: spot-trail 1.2s linear infinite; }
    .steam { animation: spot-steam 3.2s ease-in-out infinite; }
    .sink { animation: spot-sink 5.5s ease-in-out infinite; }
  }
}
.spot.two-tone { --s-second: var(--s-main); --s-second-dark: var(--s-main-dark); --s-warm: var(--s-main); --s-warm-dark: var(--s-main-dark); }
.spot.desk { --s-back: color-mix(in oklab, var(--s-main) 11%, #fbfbfc); }
[data-theme="dark"] .spot { --s-pale: color-mix(in oklab, var(--s-main) 12%, #4a505c); --s-pale-dark: color-mix(in oklab, var(--s-main) 10%, #343943); --s-pale-2: color-mix(in oklab, var(--s-main) 9%, #30343d); --s-back: color-mix(in oklab, var(--s-main) 7%, #171a20); --s-paper: color-mix(in oklab, var(--s-main) 7%, #23272f); --s-paper-dark: #10131a; --s-glass: #20283899; --s-ink: #eef1f7; --s-shade: #00000073; }
@keyframes spot-float { 50% { transform: translateY(-4px); } }
@keyframes spot-pop { from { opacity: 0; transform: scale(.7); } }
@keyframes spot-trail { from { stroke-dashoffset: 0px; } to { stroke-dashoffset: -9px; } }
@keyframes spot-steam { 50% { transform: translateY(-2px); opacity: .4; } }
@keyframes spot-sink { 50% { transform: translateY(5px); } }
`;
