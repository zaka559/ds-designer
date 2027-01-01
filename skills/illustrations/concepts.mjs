// Four products in the soft look: payment, delivery, booking, security. Each one shows another way to put the parts together.
import { box, bright, curve, f, floor, glow, hub, icon, lines, pressed, route, svg, travel, windowOf } from './kit.mjs';

const { flat, screen, tilt, plate } = floor();
const area = (x, y, w, h, r, more = 'fill="var(--back)"') => box(x, y, w, h, r, more);

// ---- Layers: what stands behind a card. The light goes up through the layers.
const [lx, ly] = flat([221, 308]), W = 176, H = 122, STEP = 88;
const rows = (x, y) => [84, 58, 98].map((w, i) => `<rect x="${f(x - 66)}" y="${f(y - 34 + i * 25)}" width="${w}" height="8" rx="4" fill="var(--sign)" opacity=".6"/>`).join('') + `<circle cx="${f(x + 56)}" cy="${f(y - 28)}" r="11" fill="var(--sign)" opacity=".55"/>`;
const front = (x, y) => icon('contactless-payment-bold', x + 60, y - 34, 28, '#fff') + `<rect x="${f(x - 72)}" y="${f(y - 44)}" width="30" height="22" rx="5" fill="#fff" opacity=".92"/><rect x="${f(x - 72)}" y="${f(y + 18)}" width="70" height="8" rx="4" fill="#fff" opacity=".85"/><rect x="${f(x - 72)}" y="${f(y + 34)}" width="42" height="7" rx="3.500" fill="#fff" opacity=".5"/>`;
const post = [[-0.4, 0.36], [0.4, -0.36], [0.4, 0.38]].map(([i, j]) => { const [x, y] = screen([lx + i * W, ly + j * H]); return `M${f(x)} ${f(y - 5)}L${f(x)} ${f(y - STEP)}`; });
const floorUp = (n, body) => `<g transform="translate(0 ${-n * STEP})">${body}</g>`;
export const layers = svg(442, 395, tilt(area(lx, ly, 292, 222, 54) + area(lx, ly, 232, 172, 36, 'fill="var(--accent)" fill-opacity=".07"'))
  + plate([lx, ly], { w: W, h: H, top: rows, r: 12 }) + lines(post, { time: 1.7, tail: 30 }) + floorUp(1, plate([lx, ly], { w: W, h: H, top: rows, r: 12 }) + lines(post, { time: 1.7, tail: 30 })) + floorUp(2, plate([lx, ly], { w: W, h: H, r: 12, high: 7, main: true, top: front })));

// ---- A city: blocks are areas, so the only line is the route. It follows the streets from door to door.
const S = 114, [sx, sy] = flat([128, 270]), at = (i, j) => [sx + i * S, sy + j * S];
const blocks = [-3, -2, -1, 0, 1, 2, 3, 4, 5].flatMap((i) => [-5, -4, -3, -2, -1, 0, 1, 2].map((j) => area(...at(i, j), S - 28, S - 28, 15, ['1,-1', '3,0', '0,-2'].includes(`${i},${j}`) ? 'fill="var(--accent)" fill-opacity=".09"' : undefined))).join('');
const [hx, hy] = at(2, -2), drive = route([[sx + 43, sy], [sx + S / 2, sy], [sx + S / 2, sy - 1.5 * S], [hx, sy - 1.5 * S], [hx, hy + 42]], 20);
const house = (i, j, high) => plate(at(i, j), { w: 52, high, r: 11 });
export const city = svg(584, 395, tilt(blocks + area(hx, hy, 112, 112, 26, 'fill="var(--accent)" fill-opacity=".12"') + lines([drive], { tail: 46, rest: 0.45, cls: 'strong' }))
  + house(1, -3, 20) + house(3, -2, 12) + plate([hx, hy], { w: 80, high: 9, main: true, top: bright((x, y) => icon('house-fill', x, y, 42, '#fff')) }) + house(0, -1, 26) + house(2, -1, 14)
  + plate([sx, sy], { w: 80, high: 8, top: pressed('storefront-fill', 40) }) + house(3, 0, 26) + house(1, 0, 16) + house(2, 1, 12));

// ---- A window: the chosen time leads to the answer.
const slot = (i, j) => [254 + (i - 2) * 66, 116 + j * 32], pick = slot(3, 1), down = `M${pick[0]} ${pick[1] + 14}L${pick[0]} 261`;
export const week = svg(514, 345, windowOf(345, { x: 53, y: 31, width: 401 },
  ['Mo', 'Tu', 'We', 'Th', 'Fr'].map((day, i) => `<text class="value" x="${slot(i, 0)[0]}" y="92" text-anchor="middle">${day}</text>`).join('')
  + [0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2, 3].map((j) => (i === 3 && j > 0 ? '' : area(...slot(i, j), 55, 23, 7, `fill="var(--${[1, 4, 6, 10, 19].includes(i * 4 + j) ? 'line' : 'back'})"`)))).join('')
  + lines([down], { time: 1.6, tail: 30 }) + box(pick[0], pick[1] + 6, 54, 22, 9, 'fill="var(--accent)" opacity=".5" filter="url(#near)"') + `<g data-center>${box(...pick, 60, 28, 8, 'fill="url(#button)"')}${icon('check-bold', ...pick, 15, '#fff')}</g>`
  + box(254, 289, 282, 34, 14, 'fill="var(--accent-deep)" opacity=".22" filter="url(#near)"') + box(254, 282, 296, 42, 14, 'fill="var(--frame)"') + glow(box(254, 282, 296, 42, 14, 'fill="none" stroke="var(--accent-light)" stroke-width="1.500"'), travel(down, { time: 1.6 }))
  + icon('calendar-blank-bold', 127, 282, 20) + `<text class="ask" x="148" y="287">Thursday, 10:30</text><g data-center>${box(375, 282, 33, 33, 16.5, 'fill="var(--ink-button)"')}${icon('check-bold', 375, 282, 16, '#fff')}</g>`));

// ---- Rings: what protects the centre. Every guard is connected to one side of the button.
const C = [255, 168];
const guards = [[132, 96, 'fingerprint-bold', 152], [378, 96, 'key-bold', 152], [112, 240, 'device-mobile-bold', 184], [398, 240, 'lock-key-bold', 184]].map(([x, y, sign, to]) => ({ x, y, sign, line: curve([x + (x < 255 ? 25 : -25), y], [x < 255 ? 217 : 293, to]) }));
export const rings = svg(510, 345, [236, 168, 104].map((r, i) => `<circle cx="${C[0]}" cy="${C[1]}" r="${r}" fill="var(--accent)" fill-opacity="${[0.028, 0.035, 0.055][i]}"/>`).join('') + lines(guards.map((g) => g.line), { time: 1.9, tail: 30 })
  + guards.map(({ x, y, sign }) => box(x, y + 7, 42, 42, 12, 'fill="var(--shade)" opacity=".24" filter="url(#near)"') + `<g data-center>${box(x, y, 50, 50, 13, 'fill="var(--frame)"')}${icon(sign, x, y, 24, 'var(--accent)')}</g>`).join('')
  + hub(...C, 76, bright((x, y) => icon('shield-check-fill', x, y, 44, '#fff'))(...C), { light: 1.9 }));

export const concepts = [
  [layers, 'Pay with a tap', 'For a bank or a payment app: layers show what stands behind a card.'],
  [city, 'Follow every parcel', 'For delivery and travel: a small city with one clear route.'],
  [week, 'Book a free time', 'For a salon, a doctor or a studio: the chosen time leads to the answer.'],
  [rings, 'Only you get in', 'For security and privacy: guards around one protected centre.'],
];
