// The same kit in four other looks.
import { box, curve, f, glow, icon, lines, route, star, svg } from './kit.mjs';

// ---- 1 Line drawing: an app taken apart. Thin black lines, white faces, one color.
const wall = ([a, b, c, d]) => (x, y, body, cls = '') => `<g class="${cls}"><g transform="matrix(${a} ${b} ${c} ${d} ${x} ${y})">${body}</g></g>`;
const stand = wall([0.87, 0.5, 0, 1]), lie = wall([0.87, 0.5, -0.87, 0.5]);
const face = (w, h, r, more = '') => `<rect width="${w}" height="${h}" rx="${r}" class="sheet" ${more}/>`;
const bar = (x, y, w, h = 7, cls = 'ink') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" class="${cls}"/>`;
const words = (x, y, text, size = 10, more = '') => `<text x="${x}" y="${y}" style="font-size:${size}px" ${more}>${text}</text>`;
const phone = stand(214, 34, `<rect x="9" y="-9" width="136" height="292" rx="27" class="far"/><rect width="136" height="292" rx="25" class="far"/><rect x="5" y="5" width="126" height="282" rx="21" class="far"/><rect x="42" y="14" width="54" height="15" rx="7.5" class="grey"/>`, 'line-art');
const chat = stand(186, 84, `${face(132, 132, 13)}${words(13, 23, 'Trip chat', 10.5, 'font-weight="600"')}${icon('user-bold', 104, 19, 10)}${words(111, 23, '4', 10, 'font-weight="600"')}<path d="M0 36H132" class="thin"/>
  <rect x="12" y="50" width="66" height="22" rx="8" class="soft"/>${bar(20, 57, 24, 7, 'grey')}${bar(48, 57, 20, 7, 'grey')}<g class="pop"><rect x="52" y="80" width="68" height="24" rx="8" class="chosen"/>${bar(61, 88, 26)}${bar(91, 88, 20)}</g>${words(13, 121, 'Message', 8.5, 'class="faint"')}`, 'line-art sway');
const list = stand(186, 236, `${face(132, 130, 13)}${words(13, 23, 'To pack', 10.5, 'font-weight="600"')}<rect x="13" y="38" width="18" height="18" rx="4.5" class="done"/><path d="M17.500 47l3.400 3.400 6-7" class="tick" pathLength="1"/>${bar(39, 43, 9)}${bar(51, 43, 9)}${bar(63, 43, 30)}
  ${[68, 94].map((y) => `<rect x="13" y="${y}" width="18" height="18" rx="4.500" class="thin"/>${bar(39, y + 2, 58, 6, 'pale-bar')}${bar(39, y + 11, 42, 6, 'pale-bar')}`).join('')}`, 'line-art');
const day = lie(150, 96, `${face(98, 72, 12)}${['9:00', '10:00', '11:00'].map((t, i) => words(10, 22 + i * 18, t, 7.5, i === 1 ? 'font-weight="600"' : 'class="faint"')).join('')}<rect x="38" y="14" width="48" height="13" rx="4" class="thin"/><rect x="38" y="32" width="48" height="26" rx="5" class="thin"/>`, 'line-art drift-left');
const label = lie(104, 162, `<rect width="44" height="17" rx="4" class="ink"/>${words(7, 12, 'SAT 14', 8, 'class="on-ink"')}`, 'line-art drift-left');
const numbers = lie(330, 196, `${face(96, 78, 12)}${[20, 30, 16, 36, 24, 42].map((h, i) => `<path d="M${14 + i * 8} 52v-36" class="thin"/><path d="M${14 + i * 8} 52v-${h * 0.82}" class="grow" style="--wait:${f(0.3 + i * 0.08)}s"/>`).join('')}${words(14, 68, 'Packed', 7.5, 'class="faint"')}${words(56, 68, '85%', 12, 'font-weight="600"')}`, 'line-art drift-right');
const nav = lie(128, 262, `<rect x="5" y="9" width="150" height="32" rx="16" class="cast"/>${face(150, 32, 16)}${['map-trifold-bold', 'chat-circle-fill', 'calendar-blank-bold', 'suitcase-bold', 'gear-bold'].map((n, i) => icon(n, 21 + i * 27, 16, 15, i === 1 ? '#111' : '#9a9a9a')).join('')}`, 'line-art');
// Each line says what belongs together: a tab and its sheet, a list and its numbers
const trace = [route([[150, 276], [150, 222], [187, 201]], 9), route([[300, 357], [345, 331], [345, 280]], 9)];
const apart = svg(442, 395, `<g transform="translate(4 -8)">${phone}${lines(trace, { tail: 22, cls: 'black' })}${list}${chat}${label}${day}${numbers}${nav}</g>`, { cls: 'paper' });

// ---- 2 Soft grey: shapes that rise out of the surface, one strong button.
const hex = (x, y, s, more) => { const p = Array.from({ length: 6 }, (_, i) => [x + s * Math.sin((i * Math.PI) / 3), y - s * Math.cos((i * Math.PI) / 3)]); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], start = m(p[5], p[0]); const d = route([start, ...p, start], s * 0.3); return `<path d="${d}Z" ${more}/>`; };
const S = 45, W = S * Math.sqrt(3) + 11, R = S * 1.5 + 9;
const cells = [[-1, 0], [0, 0, 'browser-fill', '#232323'], [1, 0], [-1.5, 1], [-0.5, 1, 'paint-brush-fill', '#d9663c'], [0.5, 1, 'sparkle-fill', '#f0973a'], [1.5, 1]].map(([i, j, sign, color]) => [292 + i * W, 72 + j * R, sign, color]);
const comb = svg(584, 395, `<rect width="584" height="395" fill="#e9e9e9"/><circle cx="292" cy="250" r="128" class="orbit"/><circle cx="292" cy="250" r="226" class="orbit"/><path d="M292 -4V12M284 17L292 12L300 17" class="orbit" style="opacity:1"/>`
  + cells.filter(([, , sign]) => !sign).map(([x, y]) => hex(x, y, S, 'class="cell"')).join('')
  + cells.filter(([, , sign]) => sign).map(([x, y, sign, color], i) => `<g class="raise" style="--wait:${i * 2 - 6}s">${hex(x + 8, y + 12, S * 0.94, 'class="cast" filter="url(#near)"')}${hex(x, y, S, 'class="cell up"')}${icon(sign, x, y, 30, color)}</g>`).join('')
  + [0, 1].map((i) => `<g class="ring" style="--wait:${i * 0.5 - 3}s">${box(292, 240, 124 + i * 12, 46 + i * 12, 23 + i * 6, 'fill="none" stroke="var(--accent-light)" stroke-width="1.800"')}</g>`).join('')
  + `${box(292, 246, 104, 34, 17, 'fill="var(--accent)" opacity=".4" filter="url(#near)"')}${box(292, 240, 113, 36, 18, 'fill="url(#blue-button)"')}<text class="mono" x="292" y="244.500" text-anchor="middle" style="fill:#fff">Generate</text>`
  + `<g>${box(292, 316, 344, 58, 15, 'class="row"')}<circle cx="146" cy="316" r="12" fill="#cfcfcf"/><circle cx="146" cy="316" r="5" fill="#fff"/><g class="typed"><text class="mono" x="172" y="312">Draw the home page</text><text class="mono" x="172" y="327">for a bike shop</text></g><path d="M284 318V330" class="cursor"/><text class="mono" x="435" y="320" text-anchor="end" style="fill:#5c5c5c">Working…</text><g class="blink"><circle cx="448" cy="316" r="9" fill="#f76a12" opacity=".22"/><circle cx="448" cy="316" r="4" fill="#f76a12"/></g></g>`
  + `<g opacity=".75">${box(292, 381, 344, 58, 15, 'class="row"')}<circle cx="146" cy="379" r="12" fill="#dadada"/><circle cx="146" cy="379" r="5" fill="#fff"/><text class="mono" x="435" y="380" text-anchor="end" style="fill:#767676">Done</text><circle cx="448" cy="377" r="4" fill="#4fb98a"/>${bar(172, 370, 52, 6, 'line-bar')}</g>`, { cls: 'grey-art' });

// ---- 3 An arc: many sources, dashed curves, one place where they meet.
const meet = [257, 196];
const around = [[92, 168, 'file-text-bold', '#17181c'], [160, 92, 'image-bold', '#e5573d'], [257, 62, 'chat-circle-fill', '#12a57c'], [354, 92, 'chart-bar-bold', '#3f7cf4'], [422, 168, 'calendar-blank-bold', '#d9783f']];
const arcs = [
  `M${122} ${176}C160 158 210 160 246 198`, 'M182 113C205 138 236 138 252 184', 'M257 92L257 180', 'M332 113C309 138 278 138 262 184', 'M392 176C354 158 304 160 268 198',
];
const sources = svg(514, 345, `<rect x="-300" y="-200" width="1114" height="760" fill="url(#mist)"/><circle cx="30" cy="250" r="130" fill="color-mix(in oklab, var(--accent) 24%, #fff)" opacity=".55" filter="url(#huge)"/><circle cx="470" cy="70" r="120" fill="color-mix(in oklab, var(--accent) 20%, #fff)" opacity=".6" filter="url(#huge)"/>`
  + lines(arcs, { time: 2.4, tail: 24, rest: 0.55, cls: 'dashed' }) + [[122, 176], [182, 113], [257, 92], [332, 113], [392, 176]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="color-mix(in oklab, var(--accent) 54%, #fff)"/>`).join('')
  + around.map(([x, y, sign, color], i) => `<g class="bob" style="--wait:${-i * 1.3}s">${box(x, y + 9, 46, 46, 23, 'fill="var(--under)" opacity=".30" filter="url(#near)"')}<g data-center>${box(x, y, 58, 58, 29, 'fill="#fff"')}${icon(sign, x, y, 27, color)}</g></g>`).join('')
  + glow(`<circle cx="${meet[0]}" cy="${meet[1]}" r="30" fill="color-mix(in oklab, var(--accent) 60%, #fff)" filter="url(#near)"/>`, 2.4) + star(...meet, 17, 'url(#jewel)') + [-11, 0, 11].map((dx, i) => `<path class="lift" style="--wait:${i * 0.12}s" d="M${257 + dx} 232V220M${253.5 + dx} 223.500L${257 + dx} 219.500L${260.5 + dx} 223.500" />`).join('')
  + box(257, 266, 232, 34, 17, 'fill="var(--under)" opacity=".30" filter="url(#near)"') + box(257, 257, 250, 42, 21, 'fill="#fff"') + icon('magnifying-glass-bold', 157, 257, 18, 'var(--grey)') + `<text class="ask" x="176" y="262" style="fill:#737b8c">Ask about your trip</text><g data-center>${box(361, 257, 33, 33, 16.5, 'fill="url(#jewel)"')}${star(361, 257, 8)}</g>`, { cls: 'mist', fit: 'meet' });

// ---- 4 Glass cards with colored shadows around one soft centre.
const C = [255, 158];
const glass = (x, y, w, h, color, body, sparks, wait) => `<g class="bob" style="--wait:${wait}s">${box(x, y + 11, w * 0.84, h * 0.84, 15, `fill="${color}" opacity=".42" filter="url(#near)"`)}${box(x + 5, y + 5, w, h, 14, `fill="${color}" opacity=".16"`)}${box(x, y, w, h, 14, `fill="#fff" fill-opacity=".93" stroke="${color}" stroke-opacity=".22"`)}${body}<path d="${sparks}" stroke="${color}" stroke-width="2.600" stroke-linecap="round" fill="none"/></g>`;
const stripe = (x, y, w, color = '#d3dcf5') => `<rect x="${x}" y="${y}" width="${w}" height="5" rx="2.500" fill="${color}"/>`;
const agents = svg(510, 345, `<rect x="-300" y="-200" width="1110" height="760" fill="#fdfdff"/><circle cx="255" cy="160" r="110" fill="#e4e1ff" opacity=".7" filter="url(#huge)"/>`
  + [[curve([141, 84], [214, 146]), '#5b8def'], [curve([137, 236], [214, 172]), '#f28b6b'], [curve([366, 74], [296, 146]), '#35b6a6'], [curve([364, 158], [298, 158]), '#8a7bf0'], [curve([366, 246], [296, 172]), '#3dbb7d']].map(([d, color]) => `<g style="--accent:${color};--head:${color};--spark:${color};--wire:color-mix(in srgb, ${color} 55%, #fff)">${lines([d], { time: 2.2, tail: 26, rest: 0.5 })}<circle cx="${d.match(/M([\d.]+)/)[1]}" cy="${d.match(/M[\d.]+ ([\d.]+)/)[1]}" r="3.600" fill="${color}"/></g>`).join('')
  + glow(`<circle cx="${C[0]}" cy="${C[1]}" r="44" fill="#8f86ff" filter="url(#wide)"/>`, 2.2) + `<g class="breathe">${star(C[0], C[1], 45, 'url(#sunset)')}</g><path d="M232 104L227 95M255 99V88M278 104L283 95" stroke="#8d93f5" stroke-width="2.600" stroke-linecap="round"/>`
  + box(255, 232, 92, 28, 9, 'fill="#8f86ff" opacity=".28" filter="url(#near)"') + box(255, 227, 96, 30, 10, 'fill="#fff"') + '<text class="label" x="255" y="231.500" text-anchor="middle">Your agent</text>'
  + glass(100, 76, 82, 74, '#5b8def', stripe(74, 56, 30, '#5b8def') + stripe(74, 68, 52) + stripe(74, 79, 52) + stripe(74, 90, 36), 'M52 42L46 35M64 34L62 26', -1)
  + glass(96, 242, 82, 74, '#f28b6b', `<rect x="68" y="218" width="56" height="48" rx="7" fill="#fff" stroke="#f6c3b2"/><path d="M68 232V225a7 7 0 0 1 7-7h42a7 7 0 0 1 7 7v7Z" fill="#f2694d"/>${[0, 1, 2].map((j) => [0, 1, 2, 3].map((i) => `<rect x="${74 + i * 12}" y="${237 + j * 9}" width="7" height="5" rx="1.500" fill="${i === 2 && j === 1 ? '#f2694d' : '#f9ddd4'}"/>`).join('')).join('')}`, 'M50 280L43 285M58 289L54 296', -3)
  + glass(402, 68, 72, 66, '#35b6a6', `<g data-center>${box(402, 68, 40, 40, 11, 'fill="#e9f8f5"')}${icon('magnifying-glass-bold', 402, 68, 25, '#1d2b3a')}</g>`, 'M443 34L449 27M450 46L458 43', -2)
  + glass(416, 158, 102, 56, '#8a7bf0', `<rect x="378" y="142" width="48" height="13" rx="6.500" fill="#dcd8ff"/><rect x="402" y="161" width="52" height="13" rx="6.500" fill="#7d71ee"/>`, 'M474 138L482 135M475 150L484 151', -4)
  + glass(402, 250, 74, 66, '#3dbb7d', [14, 22, 31, 41].map((h, i) => `<rect class="grow-bar" style="--wait:${f(0.2 + i * 0.1)}s" x="${381 + i * 11.5}" y="${271 - h}" width="8" height="${h}" rx="2.500" fill="${['#a7e3c3', '#7fd3a7', '#55c48c', '#2fae72'][i]}"/>`).join(''), 'M446 282L454 287M438 290L442 298', -5), { cls: 'glass-art', fit: 'meet' });

const extra = `<svg class="art" width="0" height="0" style="position:absolute;width:0" aria-hidden="true"><defs>
<linearGradient id="blue-button" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--accent-light)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient><linearGradient id="mist" x1="0" y1="0" x2="1" y2="1"><stop stop-color="color-mix(in oklab, var(--accent) 5%, #fff)"/><stop offset="1" stop-color="color-mix(in oklab, var(--accent) 8%, #fff)"/></linearGradient>
<linearGradient id="jewel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="var(--spark)"/><stop offset=".55" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--under)"/></linearGradient>
<linearGradient id="sunset" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="#4ea2ff"/><stop offset=".5" stop-color="#8a78f5"/><stop offset=".8" stop-color="#e59ad0"/><stop offset="1" stop-color="#ffb58c"/></linearGradient>
<filter id="huge" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="38"/></filter></defs></svg>`;

export const styles = [
  [extra + apart, 'Line drawing', 'An app taken apart: thin lines, white sheets and one color.'],
  [comb, 'Soft grey', 'Shapes rise out of the surface, and one strong button leads the eye.'],
  [sources, 'Arc', 'Many sources send dashed lines to the place where they meet.'],
  [agents, 'Glass cards', 'Each card has its own color, and its line carries that color.'],
];
export const stylesCss = `
.paper .sheet { fill: #fff; stroke: #161616; stroke-width: 1.1; } .paper .far { fill: #fff; stroke: #bdbdbd; stroke-width: 1; } .paper .thin { fill: none; stroke: #cfcfcf; stroke-width: 1; }
.paper .ink { fill: #111; } .paper .grey { fill: #c9c9c9; } .paper .soft { fill: #efefef; } .paper .pale-bar { fill: #ececec; } .paper .cast { fill: #f0f0f0; } .paper text { fill: #161616; letter-spacing: -.02em; } .paper .faint { fill: #6f6f6f; } .paper .on-ink { fill: #fff; font-weight: 600; letter-spacing: .02em; }
.paper .chosen { fill: #dff8dd; stroke: #2f9e3a; stroke-width: 1; } .paper .done { fill: #7fe07a; } .paper .tick { fill: none; stroke: #10380f; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; } .paper .grow { fill: none; stroke: #111; stroke-width: 3.4; }
.black { --accent: #111; --head: #111; --spark: #999; --wire: #b5b5b5; }
.grey-art .cell { fill: #eeeeee; stroke: #f4f4f4; stroke-width: 1; } .grey-art .up { fill: #f6f6f6; stroke: #fff; stroke-width: 1.5; } .grey-art .cast { fill: #8a8a8a; opacity: .38; } .grey-art .orbit { fill: none; stroke: #dadada; stroke-width: 1.5; opacity: .8; }
.grey-art .row { fill: #f0f0f0; stroke: #fafafa; stroke-width: 1.5; filter: drop-shadow(0 2px 1px #0002); } .grey-art .line-bar { fill: #d6d6d6; } .mono { font-size: 11.5px; } .art .mono { font-family: ui-monospace, "Cascadia Mono", Consolas, monospace; } .grey-art .cursor { stroke: var(--accent); stroke-width: 2; } .ring { opacity: .7; }
.art .dashed .line { stroke: color-mix(in oklab, var(--accent) 36%, #fff); stroke-width: 1.4; stroke-dasharray: .032 .028; } .dashed { --spark: color-mix(in oklab, var(--accent) 40%, #fff); } .mist .lift { fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@media (prefers-reduced-motion: no-preference) {
  .art .dashed .line { animation: none; }
  .bob { animation: bob 6.5s ease-in-out var(--wait) infinite; } .sway { animation: bob 8s ease-in-out infinite; } .drift-left { animation: drift-left 8s ease-in-out infinite; } .drift-right { animation: drift-right 8s ease-in-out infinite; }
  .pop { animation: pop .5s cubic-bezier(.2, .8, .2, 1) 1s backwards; } .tick { animation: draw .45s ease-out 1.3s backwards; } .grow-bar { transform-box: fill-box; transform-origin: bottom; animation: rise-bar .7s cubic-bezier(.2, .8, .2, 1) var(--wait) backwards; } .grow { transform-box: fill-box; transform-origin: bottom; animation: rise-bar .7s cubic-bezier(.2, .8, .2, 1) var(--wait) backwards; }
  .raise { animation: raise 6s ease-in-out var(--wait) infinite; } .ring { transform-box: fill-box; transform-origin: center; animation: ring 3s ease-out var(--wait) infinite; }
  .typed { clip-path: inset(0 0 0 0); animation: type 6s steps(18) infinite; } .cursor { animation: cursor 1s steps(1) infinite; } .blink { animation: blink 1.6s ease-in-out infinite; } .lift { animation: lift 1.6s ease-in-out var(--wait) infinite; }
  .breathe { transform-box: fill-box; transform-origin: center; animation: breathe 4.4s ease-in-out infinite; }
}
@keyframes bob { 50% { transform: translateY(-4px); } } @keyframes drift-left { 50% { transform: translate(-7px, -3px); } } @keyframes drift-right { 50% { transform: translate(7px, 3px); } }
@keyframes pop { from { opacity: 0; transform: translateY(8px); } } @keyframes rise-bar { from { transform: scaleY(0); } }
@keyframes raise { 0%, 60%, 100% { transform: none; } 30% { transform: translate(-2px, -5px); } } @keyframes ring { from { opacity: .9; transform: scale(.93); } to { opacity: 0; transform: scale(1.09, 1.2); } }
@keyframes type { 0% { clip-path: inset(0 100% 0 0); } 35%, 100% { clip-path: inset(0 0 0 0); } } @keyframes cursor { 50% { opacity: 0; } } @keyframes blink { 50% { opacity: .35; } } @keyframes lift { 50% { transform: translateY(-4px); } } @keyframes breathe { 50% { transform: scale(1.04) rotate(3deg); } }
`;
