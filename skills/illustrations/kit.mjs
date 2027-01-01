// Parts for illustrations of product features: lines with light, tilted plates, buttons, pills, labels, windows.
// Every function returns SVG text. Write a small script that puts the parts together and saves an HTML file.
import fs from 'node:fs';

export const f = (n) => +n.toFixed(2);
export const svg = (w, h, body, { cls = '', fit = 'slice' } = {}) => `<svg class="art ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid ${fit}" aria-hidden="true">${body}</svg>`;
/** A rectangle with its middle at x, y. Use it for everything that has a middle, then nothing can sit beside it. */
export const box = (x, y, w, h, r, more = '') => `<rect x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${f(w)}" height="${f(h)}" rx="${r}" ${more}/>`;

// ---- Lines

/** A line with round corners through points. */
export const route = (points, r = 16) => points.map(([x, y], i) => {
  if (!i) return `M${f(x)} ${f(y)}`;
  if (i === points.length - 1) return `L${f(x)} ${f(y)}`;
  const to = ([a, b], end) => { const d = Math.hypot(a - x, b - y), k = Math.min(r, end ? d : d / 2) / d; return `${f(x + (a - x) * k)} ${f(y + (b - y) * k)}`; };
  return `L${to(points[i - 1], i === 1)}Q${f(x)} ${f(y)} ${to(points[i + 1], i === points.length - 2)}`;
}).join('');

/** A curve that leaves one side straight and arrives at the other side straight. */
export const curve = ([x, y], [x2, y2], way = 'across') => (way === 'across'
  ? `M${f(x)} ${f(y)}C${f((x + x2) / 2)} ${f(y)} ${f((x + x2) / 2)} ${f(y2)} ${f(x2)} ${f(y2)}`
  : `M${f(x)} ${f(y)}C${f(x)} ${f((y + y2) / 2)} ${f(x2)} ${f((y + y2) / 2)} ${f(x2)} ${f(y2)}`);

/** How long a line of M, L, Q and C is. */
export function length(d) {
  let sum = 0, at = [0, 0];
  for (const [, kind, text] of d.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const n = text.trim().split(/[\s,]+/).map(Number), p = [at];
    for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]]);
    if (kind !== 'M') {
      let last = at;
      for (let i = 1; i <= 24; i++) {
        let q = p; // de Casteljau: works for lines and both kinds of curves
        while (q.length > 1) q = q.slice(1).map((b, j) => [q[j][0] + ((b[0] - q[j][0]) * i) / 24, q[j][1] + ((b[1] - q[j][1]) * i) / 24]);
        sum += Math.hypot(q[0][0] - last[0], q[0][1] - last[1]);
        last = q[0];
      }
    }
    at = p.at(-1);
  }
  return sum;
}

/** Seconds until a light has crossed a line. Give it to glow(), then the part lights up when the light arrives. */
export const travel = (d, { speed = 78, time } = {}) => time ?? length(d) / lights(d) / speed;
const lights = (d) => Math.max(1, Math.round(length(d) / 230));

/**
 * Lines with a light that always flows. There is never a moment without light, because the next one enters when the last one leaves.
 * list: paths, or { d, wait }. time: the same seconds for all, so that they arrive together. rest: where the light stands without movement, 0 to 1.
 * soft: the light fades at both ends. back: false hides the line itself.
 */
export function lines(list, { speed = 78, time, tail = 30, rest = 0.6, soft = false, back = true, cls = '' } = {}) {
  const all = list.map((l) => (typeof l === 'string' ? { d: l } : l));
  const many = tail > 100 ? 26 : 10; // a long light needs more steps
  const steps = Array.from({ length: many }, (_, i) => f((tail * (many - i)) / many));
  return `<g class="lines ${cls}">${back ? all.map(({ d }) => `<path class="line" d="${d}" pathLength="1"/>`).join('') : ''}${all.map(({ d, wait = 0 }, i) => {
    const gap = time ? length(d) : length(d) / lights(d), seconds = travel(d, { speed, time });
    return `<g style="--gap:${f(gap)};--time:${f(seconds)}s;--wait:${f(wait || (time ? 0 : -i * 0.31 * seconds))}s">${steps.map((len, j) => `<path class="light" d="${d}" style="--len:${len};--lead:${soft ? f((tail + len) / 2) : len};--rest:${rest};--mix:${Math.round((j / (many - 1)) * 100)}%;--o:${many > 10 ? 0.11 : 0.3}"/>`).join('')}</g>`;
  }).join('')}</g>`;
}
/** Small grey dots where a line ends. */
export const dots = (points) => points.map(([x, y]) => `<circle class="dot" cx="${f(x)}" cy="${f(y)}" r="3"/>`).join('');
/** Wraps something that lights up each time a light arrives: seconds from travel(), and the same wait as the line. */
export const glow = (body, seconds, wait = 0, cls = '') => `<g class="glow ${cls}" style="--time:${f(seconds)}s;--wait:${f(wait)}s">${body}</g>`;

// ---- Signs

// Some signs do not stand in the middle of their own file: how far, as a part of the size. Measure it, do not judge it by eye.
const OFF = { 'shield-check-fill': [0, 0.043], 'lock-key-bold': [0, -0.047], 'key-bold': [0.012, -0.022] };
/** A sign of assets/icons.svg with its middle at x, y. */
export const icon = (name, x, y, s, color = 'var(--ink)') => `<use href="assets/icons.svg#${name}" x="${f(x - s / 2 - (OFF[name]?.[0] ?? 0) * s)}" y="${f(y - s / 2 - (OFF[name]?.[1] ?? 0) * s)}" width="${s}" height="${s}" style="color:${color}"/>`;
export const star = (x, y, s, fill = '#fff') => `<path fill="${fill}" d="M${f(x)} ${f(y - s)}C${f(x + s * 0.13)} ${f(y - s * 0.32)} ${f(x + s * 0.32)} ${f(y - s * 0.13)} ${f(x + s)} ${f(y)}C${f(x + s * 0.32)} ${f(y + s * 0.13)} ${f(x + s * 0.13)} ${f(y + s * 0.32)} ${f(x)} ${f(y + s)}C${f(x - s * 0.13)} ${f(y + s * 0.32)} ${f(x - s * 0.32)} ${f(y + s * 0.13)} ${f(x - s)} ${f(y)}C${f(x - s * 0.32)} ${f(y - s * 0.13)} ${f(x - s * 0.13)} ${f(y - s * 0.32)} ${f(x)} ${f(y - s)}Z"/>`;

// ---- A tilted floor

/** Draw flat, then tilt. a, b is where "right" goes on the screen, c, d where "down" goes. */
export function floor([a, b, c, d] = [0.97, 0.175, -0.49, 0.62]) {
  const det = a * d - b * c;
  /** From the screen to the floor, and back. */
  const flat = ([x, y]) => [(d * x - c * y) / det, (a * y - b * x) / det];
  const screen = ([x, y]) => [a * x + c * y, b * x + d * y];
  const tilt = (body) => `<g transform="matrix(${a} ${b} ${c} ${d} 0 0)">${body}</g>`;
  const up = (h) => { const [x, y] = flat([0, -h]); return `translate(${f(x)} ${f(y)})`; };
  /** A plate with real thickness, its middle at x, y of the floor. top(x, y) draws on it. light: seconds of the light that arrives. */
  const plate = ([x, y], { w = 100, h = w, high = 5, r = 9, main = false, top, light, wait = 0, side = 'left' }) => {
    const layers = Array.from({ length: high }, (_, i) => `<g transform="${up(i)}">${box(x, y, w, h, r, `style="fill:color-mix(in srgb, var(--${main ? 'accent-side' : 'side'}) ${Math.round((i / high) * 100)}%, var(--${main ? 'accent-deep' : 'side-deep'}))"`)}</g>`).join('');
    const shadow = `<g transform="${up(-9)}">${box(x, y, w * 0.97, h * 0.97, r, `fill="var(--${main ? 'accent-deep' : 'shade'})" opacity="${main ? 0.5 : 0.28}" filter="url(#near)"`)}</g>`;
    const edge = light ? glow(`<g transform="${up(-3)}">${box(x, y, w + 9, h + 9, r + 5, `fill="none" stroke="url(#edge-${side})" stroke-width="9" filter="url(#soft)"`)}</g>`, light, wait) : '';
    return tilt(shadow + edge + layers + `<g transform="${up(high)}">${box(x, y, w, h, r, `fill="url(#${main ? 'face' : 'pale'})"`)}${box(x, y, w - 1.5, h - 1.5, r - 0.75, `fill="none" stroke="url(#${main ? 'rim' : 'rim-pale'})" stroke-width="1.5"`)}${top ? top(x, y) : ''}</g>`);
  };
  return { flat, screen, tilt, up, plate };
}
/** A sign that looks pressed into a pale plate. */
export const pressed = (name, s = 46) => (x, y) => icon(name, x + 1.1, y + 1.6, s, 'var(--press)') + icon(name, x - 0.5, y - 0.7, s, 'var(--sign-deep)') + icon(name, x, y, s, 'var(--sign)');
export const bright = (draw) => (x, y) => `<g filter="url(#tight)" opacity=".75">${draw(x, y)}</g>${draw(x, y)}`;

// ---- Flat parts

/** The main button. Frame, face and sign share one middle. */
export const hub = (x, y, s, sign, { frame = true, light = 0, wait = 0 } = {}) => box(x, y + s * 0.2, s * 0.86, s * 0.86, s * 0.22, 'fill="var(--under)" opacity=".42" filter="url(#wide)"')
  + (light ? glow(box(x, y, s * 1.16, s * 1.16, s * 0.28, 'fill="var(--accent-light)" opacity=".6" filter="url(#wide)"'), light, wait) : '')
  + (frame ? box(x, y + 4, s + 8, s + 8, s * 0.13 + 4, 'fill="var(--shade)" opacity=".30" filter="url(#tight)"') : '')
  + `<g data-center>${frame ? box(x, y, s + 9, s + 9, s * 0.13 + 4.5, 'fill="var(--frame)"') : ''}${box(x, y, s, s, s * 0.13, 'fill="url(#button)"')}${box(x, y, s - 1.5, s - 1.5, s * 0.13 - 0.75, 'fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"')}<g>${sign}</g></g>`;
export const pill = (x, y, w, [name, value, sign], { light = 2, wait = 0 } = {}) => box(x, y + 7, w - 10, 32, 16, 'fill="var(--accent)" opacity=".16" filter="url(#near)"')
  + box(x, y + 0.8, w, 38, 19, 'fill="url(#pill-edge)"') + glow(box(x, y + 0.8, w, 38, 19, 'fill="var(--accent-light)" opacity=".55"'), light, wait) + box(x, y, w - 3.5, 34.5, 17.25, 'fill="var(--frame)"')
  + icon(sign, x - w / 2 + 22, y, 15) + `<text class="label" x="${f(x - w / 2 + 35)}" y="${f(y + 4.5)}">${name}</text><text class="value" x="${f(x + w / 2 - 16)}" y="${f(y + 4.5)}" text-anchor="end">${value}</text>`;
/** A grey label. x is the middle. */
export const tag = (x, y, w, name, sign) => box(x, y, w, 32, 9, 'fill="var(--back)"') + (name ? icon(sign, x - w / 2 + 22, y, 18, 'var(--grey)') + `<text class="tag" x="${f(x - w / 2 + 37)}" y="${f(y + 5.5)}">${name}</text>` : icon(sign, x, y, 18, 'var(--grey)'));

/** A browser window, with one behind it and one at each side. Its frame has a light that runs around. */
export const windowOf = (h, { x, y, width }, body) => {
  const side = (left) => `<rect x="${left}" y="${y + 13}" width="140" height="${h}" rx="15" fill="var(--card)" stroke="var(--line)" stroke-width="5"/>`;
  const frame = route([[x, h + 20], [x, y], [x + width, y], [x + width, h + 20]], 17);
  const lamps = (left, top, o) => ['#f2564d', '#f5ae1d', '#27c13f'].map((c, i) => `<circle cx="${f(left + i * 12.8)}" cy="${top}" r="4" fill="${c}" opacity="${o}"/>`).join('');
  return side(x - 157) + side(x + width + 17) + `<rect x="${x + 15}" y="-20" width="${width - 30}" height="${h}" fill="var(--line)" opacity=".55"/>${lamps(x + 37, 12, 0.22)}`
    + `<rect x="${x + 8}" y="${y + 16}" width="${width - 16}" height="${h}" rx="17" fill="var(--shade)" opacity=".16" filter="url(#wide)"/><path d="${frame}Z" fill="var(--frame)"/><path d="${frame}" fill="none" stroke="var(--line)" stroke-width="6"/>`
    + lines([frame], { tail: 250, soft: true, back: false, time: 9, rest: 0.435, cls: 'rim' }) + lamps(x + 22, y + 21, 1) + body;
};

/** The colors of the parts, light and dark. Every tone comes from --brand, so set it once in tokens.css. */
export const tokens = `.art {
  --accent: var(--brand, #146ef5); --accent-light: color-mix(in oklab, var(--accent) 68%, #fff); --accent-side: color-mix(in oklab, var(--accent) 64%, #fff); --accent-deep: oklch(from var(--accent) calc(l * .87) c h);
  --spark: oklch(from var(--accent) .84 calc(c * .5) calc(h - 24)); --head: oklch(from var(--accent) calc(l * .86) c h); --under: oklch(from var(--accent) .68 calc(c * .7) calc(h + 8));
  --card: #ffffff; --line: #efefef; --back: oklch(from var(--accent) .977 calc(c * .025) h); --ink: #222326; --muted: #6f7279; --grey: #74777f; --ink-button: #2b2d33;
  --frame: #ffffff; --edge: oklch(from var(--accent) .91 calc(c * .15) h); --edge-deep: oklch(from var(--accent) .84 calc(c * .28) h); --wire: oklch(from var(--accent) .895 calc(c * .08) h); --shade: oklch(from var(--accent) .5 calc(c * .25) h);
  --tile: #fcfcfd; --tile-end: oklch(from var(--accent) .955 calc(c * .07) h); --tile-rim: #ffffff; --side: #ededf0; --side-deep: #dadce2; --sign: oklch(from var(--accent) .87 calc(c * .24) h); --sign-deep: oklch(from var(--accent) .79 calc(c * .32) h); --press: #ffffff;
  --font: "Plus Jakarta Sans", system-ui, sans-serif;
}
[data-theme="dark"] .art {
  --spark: color-mix(in oklab, var(--accent) 80%, #6fd0ff); --head: color-mix(in oklab, var(--accent) 45%, #fff); --under: var(--accent); --accent-side: color-mix(in oklab, var(--accent) 76%, #050d2c); --accent-deep: color-mix(in oklab, var(--accent) 54%, #050d2c);
  --card: #0e1015; --line: #1c1f27; --back: #151820; --ink: #f2f3f6; --muted: #9ba0ac; --grey: #9095a2; --ink-button: #3a3e4a;
  --frame: #171a22; --edge: color-mix(in oklab, var(--accent) 38%, #1c2230); --edge-deep: color-mix(in oklab, var(--accent) 55%, #1c2230); --wire: #2e3442; --shade: #000000;
  --tile: #2a2f3b; --tile-end: #1c2130; --tile-rim: #4a5265; --side: #1d212b; --side-deep: #0d0f15; --sign: color-mix(in oklab, var(--accent) 30%, #98a0b2); --sign-deep: color-mix(in oklab, var(--accent) 34%, #565e70); --press: #12151d;
}
`;

/** The shapes, colors and shadows that the parts use. Once in each page. */
const blend = (id, stops, to = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${to}>${stops.map(([at, color, o = 1]) => `<stop offset="${at}" style="stop-color:${color};stop-opacity:${o}"/>`).join('')}</linearGradient>`;
export const defs = `<svg class="art" width="0" height="0" style="position:absolute;width:0" aria-hidden="true"><defs>
${blend('face', [[0, 'var(--accent)'], [1, 'var(--accent)']])}${blend('rim', [[0, '#fff', 0.1], [0.6, '#fff', 0.12], [1, '#fff', 0.5]], 'x1="0" y1="0" x2=".6" y2="1"')}
${blend('pale', [[0, 'var(--tile)'], [0.45, 'var(--tile)'], [1, 'var(--tile-end)']], 'x1=".7" y1="0" x2=".3" y2="1"')}${blend('rim-pale', [[0, 'var(--tile-rim)'], [1, 'var(--tile-rim)']])}
${blend('pill-edge', [[0, 'var(--edge)'], [1, 'var(--edge-deep)']])}${blend('area', [[0, 'var(--back)'], [1, 'var(--back)']])}
${['left', 'right', 'bottom'].map((s) => blend(`edge-${s}`, [[0, 'var(--spark)'], [0.42, 'var(--spark)', 0.55], [0.72, 'var(--spark)', 0]], { left: 'x1="0" y1=".2" x2="1" y2=".5"', right: 'x1="1" y1="0" x2="0" y2=".6"', bottom: 'x1=".3" y1="1" x2=".6" y2="0"' }[s])).join('')}
<radialGradient id="button" cx=".5" cy=".5" r=".72"><stop offset=".55" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent-light)"/></radialGradient>
${[['tight', 3.2], ['soft', 4.6], ['near', 7], ['wide', 15]].map(([id, n]) => `<filter id="${id}" x="-60%" y="-90%" width="220%" height="280%"><feGaussianBlur stdDeviation="${n}"/></filter>`).join('')}
</defs></svg>`;

/** Everything stands inside of .art, so that it does not touch the styles of the page. */
export const css = `
.art {
  display: block; width: 100%;
  text { font-family: var(--font); fill: var(--ink); }
  .label { font-size: 13px; font-weight: 500; letter-spacing: -.03em; } .value { font-size: 13px; letter-spacing: -.02em; fill: var(--muted); } .ask { font-size: 15px; letter-spacing: -.03em; fill: var(--muted); } .tag { font-size: 15.5px; letter-spacing: .01em; fill: var(--grey); }
  .line { fill: none; stroke: var(--wire); stroke-width: 1.25; }
  .dot { fill: var(--wire); }
  /* A light is ten strokes of different length on top of each other, so its tail fades. Without movement it stands still. */
  .light { fill: none; stroke: color-mix(in srgb, var(--head) var(--mix), var(--spark)); stroke-width: 2; opacity: var(--o); stroke-dasharray: var(--len) calc(var(--gap) - var(--len)); stroke-dashoffset: calc(var(--lead) - var(--gap) * var(--rest)); }
  .rim .light { stroke-width: 6; } .strong .line { stroke-width: 3; } .strong .light { stroke-width: 4; }
  .glow { opacity: .3; }
  @media (prefers-reduced-motion: no-preference) {
    .line { stroke-dasharray: 1; animation: art-draw .9s cubic-bezier(.6, 0, .2, 1) backwards; }
    .light { animation: art-flow var(--time) linear var(--wait) infinite; }
    .line ~ g { animation: art-come .4s ease-out .8s backwards; } /* first the line, then its light */
    .glow { animation: art-glow var(--time) ease-out var(--wait) infinite; }
    &.wait * { animation-play-state: paused !important; }
  }
}
/* Both ends need "* 1px": without a unit the browser jumps from one value to the other, and the light seems to stand still. */
@keyframes art-flow { from { stroke-dashoffset: calc(var(--lead) * 1px); } to { stroke-dashoffset: calc((var(--lead) - var(--gap)) * 1px); } }
@keyframes art-glow { 0% { opacity: 1; } 65%, 90% { opacity: .12; } 100% { opacity: 1; } }
@keyframes art-come { from { opacity: 0; } }
@keyframes art-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
`;
/** A picture that is not in view waits. */
export const script = `<script>
  const inView = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('wait', !e.isIntersecting)), { threshold: 0.2 });
  document.querySelectorAll('svg.art').forEach((art) => { art.classList.add('wait'); inView.observe(art); });
</script>`;
/** Puts pictures into a page, between <!-- picture: name --> and <!-- /picture -->. Run it again after each change. */
export function put(page, pictures) {
  let html = fs.readFileSync(page, 'utf8');
  for (const [name, art] of Object.entries(pictures)) {
    const place = new RegExp(`(<!-- picture: ${name} -->)[\\s\\S]*?(<!-- /picture -->)`);
    if (!place.test(html)) throw new Error(`${page} has no place for the picture "${name}"`);
    html = html.replace(place, (_, start, end) => start + art + end);
  }
  fs.writeFileSync(page, html);
}
