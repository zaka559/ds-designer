// Error and empty screens. Each picture shows one sentence. Use them as examples, not as a set to copy from.
import { icon } from './kit.mjs';
import { badge, barrier, blob, board, browser, bubble, c, chart, circle, cloud, cone, cube, cursor, diamond, disc, float, folder, ground, hole, key, keyhole, laptop, lens, lift, mug, onFloor, pencil, phone, photo, plane, pool, pop, rect, rows, shape, sheet, slab, spark, spot, step, stroke, tile, trail, upright } from './spots.mjs';

// ---- Floating parts: a pale thing, and in front of it the one strong shape

/** The lens looks at the cards and finds nothing. */
export const nothingFound = spot(disc(122, 98, 74) + diamond(28, 50, 11) + diamond(208, 62, 8, 'main', 0.25) + circle(26, 116, 4, 'main', 'opacity=".3"')
  + browser(40, 42, 150, 100, { body: `${rect(13, 9, 124, 14, 7, 'pale-2')}${icon('magnifying-glass-bold', 126, 16, 8, c('main'))}${[13, 57, 101].map((x) => rect(x, 33, 36, 30, 3, 'pale-2') + rows(x, 69, [26, 16], { h: 3, gap: 6 })).join('')}` })
  + float(lens(158, 112, 23, { body: stroke('M150 112H166', 'main', 4) }), -2));

/** The page is a door, and the key is somewhere else. */
export const noAccess = spot(disc(112, 98, 74) + diamond(34, 46, 10) + diamond(204, 44, 8, 'main', 0.25) + circle(30, 128, 4, 'main', 'opacity=".3"')
  + browser(50, 30, 116, 132, { body: `${rect(0, 0, 116, 114, 0, 'main')}<path d="M0 0H116V114H0Z" fill="url(#spot-shine)"/>${rect(11, 11, 94, 102, 4, 'main-dark', 'opacity=".28"')}${circle(58, 58, 25, 'main-dark', 'opacity=".45"')}${circle(58, 56, 25, 'on')}${keyhole(58, 56, 17)}` }) + rect(50, 157, 116, 5, 2, 'pale')
  + trail('M139 112C158 130 166 96 184 110', 'second') + float(key(196, 132, 15, { turn: 58 }), -2));

/** An open folder, with room for the first file. */
export const noFiles = spot(disc(120, 98, 72) + diamond(44, 48, 9) + circle(202, 62, 5, 'main', 'opacity=".25"') + spark(52, 138, 6, 'pale')
  + folder(62, 70, 116, 80, { inside: float(lift(sheet(84, 38, 72, 74, { body: rows(12, 18, [30, 48, 42, 48]) })), -3) }) + pop(badge(174, 142, 19, 'cloud-arrow-up-fill', { color: 'second' })));

/** Two people, and the first word is still missing. */
export const noMessages = spot(disc(124, 98, 72) + diamond(200, 42, 10) + diamond(40, 132, 8, 'main', 0.25)
  + phone(82, 24, 78, 146, { body: `${circle(35, 25, 9, 'pale-2')}${rows(20, 40, [30], { h: 4 })}${rect(8, 54, 36, 13, 4, 'pale-2')}${rect(26, 73, 36, 13, 4, 'pale-2')}${rect(8, 92, 28, 13, 4, 'pale-2')}${rect(8, 117, 54, 13, 6.5, 'pale-2')}` })
  + float(bubble(36, 58, 66, 36, { lines: [0.9, 0.66, 0.4] }), -1) + float(bubble(138, 98, 66, 30, { color: 'second', tail: 'right', lines: [0.9, 0.55] }), -4));

/** The card is there, and its way is blocked. */
export const paymentFailed = spot(disc(120, 98, 72) + diamond(48, 46, 10, 'main', 0.25) + diamond(202, 128, 9) + tile(62, 48, 116, 78, { body: rows(14, 46, [40, 88, 60]) })
  + float(`<g transform="rotate(-7 116 104)">${lift(slab(54, 72, 124, 74, 8, 'main') + rect(54, 86, 124, 13, 0, 'main-dark') + rect(66, 112, 20, 14, 3, 'on', 'opacity=".9"') + rect(66, 133, 48, 4, 2, 'on', 'opacity=".75"') + rect(150, 133, 16, 4, 2, 'on', 'opacity=".5"'))}</g>`, -2) + pop(badge(176, 76, 18, 'x-bold', { color: 'alert' })));

// ---- Two tones: pale shapes, white cards, one strong color

/** The pencil has made the last tick. */
export const allDone = spot(lift(sheet(64, 34, 102, 130, { cut: 20, color: 'pale-dark', fold: 'pale-dark', r: 8 }) + sheet(64, 30, 102, 130, { cut: 20, fold: 'pale', r: 8, body: rows(16, 20, [[34, 'pale'], [48, 'pale-2']], { gap: 12 }) + rows(16, 108, [[62, 'pale-2']]) }))
  + stroke('M84 97l21 21 44 -52', 'main-dark', 14) + stroke('M84 93l21 21 44 -52', 'main', 14) + stroke('M85 90l20 20 42 -50', 'main-light', 2.500, 'opacity=".9"') + float(pencil(152, 56, 44, 42), -2), { look: 'two-tone' });

/** The first block stands. The places of the others are marked. */
export const firstProject = spot(pool(120, 158, 120, 9) + cube(85.400, 60, 40, { ghost: true }) + cube(154.600, 60, 40, { ghost: true }) + cube(120, 40, 40, { ghost: true }) + pop(cube(120, 80, 40))
  + float(badge(174, 42, 15, 'plus-bold'), -2) + cursor(150, 128, 21) + spark(56, 48, 6, 'main') + spark(66, 36, 3, 'main'), { look: 'two-tone' });

/** The line is waiting for its first point. */
export const noData = spot(lift(rect(44, 40, 152, 104, 9, 'pale') + rect(44, 54, 152, 2.5, 0, 'paper') + [0, 1, 2].map((i) => circle(56 + i * 9, 47, 2.6, 'on')).join('')) + lift(rect(58, 68, 124, 84, 6))
  + [0, 1, 2].map((i) => stroke(`M70 ${86 + i * 18}H170`, 'pale-2', 1.5)).join('') + chart(70, 84, 100, 54, [0.1, 0.45, 0.3, 0.68, 0.55, 0.95], { ghost: true }) + pop(circle(70, 132.6, 12, 'main', 'opacity=".2"') + circle(70, 132.6, 6, 'main') + circle(68.4, 131, 1.700, 'on', 'opacity=".7"')) + float(tile(146, 128, 62, 30, { r: 15, body: rect(12, 11, 26, 8, 4, 'pale') + icon('caret-down-bold', 48, 15, 10, c('pale')) }), -3), { look: 'two-tone' });

/** A signpost, and nobody has written a name on it. */
export const noPlaces = spot(pool(122, 166, 74, 5) + pool(122, 166, 26, 3) + lift(rect(118, 34, 8, 132, 3, 'pale-dark') + rect(118, 34, 3.500, 132, 2, 'pale')) + circle(122, 32, 6, 'pale-dark') + board(104, 84, 68, 25, 1) + board(140, 118, 62, 25, -1) + rows(118, 94, [[36, 'on']], { h: 5 }) + rows(88, 128, [[34, 'on']], { h: 5 })
  + float(board(144, 46, 76, 28, -1, 'main') + `<g data-center>${icon('plus-bold', 104, 60, 15, c('on'))}</g>`, -1) + shape('M82 166c2 -9 12 -11 16 -4c5 -3 9 0 9 4Z', 'pale') + shape('M140 166c1 -6 9 -7 12 -2c4 -1 6 0 6 2Z', 'pale-2') + spark(190, 50, 5, 'pale') + spark(62, 96, 4, 'pale'), { look: 'two-tone' });

// ---- Small desk scenes: a soft cloud of color, a ground line, something that stands on it

/** The tray is empty, and the last letter flies away. */
export const inboxZero = spot(blob(0) + ground() + pool(118, 153, 116, 3.500) + pool(197, 153, 24, 2.500) + trail('M116 92C112 62 142 70 138 88C134 104 104 92 122 66C140 42 164 58 184 48') + float(plane(196, 41, 16, { turn: -8 }), -1)
  + shape('M70 110L84 90H152L166 110Z', 'main-dark') + shape('M84 90H152L157 97H79Z', 'ink', 'opacity=".35"') + lift(slab(64, 108, 108, 40, 7, 'main')) + shape('M98 107.500H138C138 118 130 121 118 121S98 118 98 107.500Z', 'main-dark') + rect(96, 128, 44, 11, 3, 'on') + rows(102, 132, [[20, 'pale']], { h: 3.500 })
  + mug(196, 153), { look: 'desk' });

/** A barrier stands in front of the page. */
export const maintenance = spot(blob(1) + ground() + pool(128, 153, 130, 3.500) + pool(206, 153, 38, 2.500) + lift(slab(72, 46, 112, 104, 7, 'main') + shape('M72 60V53a7 7 0 0 1 7 -7h98a7 7 0 0 1 7 7v7Z', 'main-dark') + [0, 1, 2].map((i) => circle(81 + i * 7, 53, 1.900, 'on', 'opacity=".85"')).join('') + rect(84, 71, 34, 26, 3, 'main-light', 'opacity=".75"') + rows(126, 74, [[46, 'main-light'], [34, 'main-light'], [42, 'main-light']], { h: 5, gap: 10 }))
  + barrier(56, 104, 118) + cone(206, 153), { look: 'desk' });

/** The plug is out. */
export const offline = spot(blob(0) + ground() + pool(120, 153, 122, 3.500) + pool(46, 153, 26, 2.500) + mug(44, 153) + laptop(78, 88, 88, 56, { body: '<path d="M0 0H80V48H0Z" fill="url(#spot-shine)"/>' + icon('wifi-slash-bold', 40, 24, 27, c('on')) })
  + stroke('M178 149C206 149 186 118 200 106', 'main-dark', 3) + `<g transform="rotate(28 203 100)">${slab(196, 92, 14, 13, 3, 'main', 2)}${rect(199, 85, 2.600, 8, 1, 'main-dark')}${rect(205, 85, 2.600, 8, 1, 'main-dark')}</g>` + lift(rect(195, 41, 28, 28, 6, 'pale') + rect(195, 38, 28, 28, 6)) + circle(204.500, 52, 2.200, 'main-dark') + circle(213.500, 52, 2.200, 'main-dark')
  + stroke('M193 82l-5 -5M203 79v-4', 'warm', 2.400) + `<g opacity=".9">${cloud(112, 56, 15, 'pale-2')}</g>`, { look: 'desk' });

// ---- Cut into the floor

const S = 23, X = 124, Y = 34, at = (i, j) => { const [x, y] = step(i, j, S); return [X + x, Y + y]; };
const number = (signs) => { let i = 0; return signs.split('').map((sign) => { const from = i; i += sign === '0' ? 5 : 4; return hole(sign, ...at(from, 0), S, { deep: 30, id: `${signs}-${from}` }); }).join(''); };
/** Something in the hole that starts at i. Its front edge hides what lies deeper. */
const inHole = (i, id, body) => `<clipPath id="${id}"><path d="M${at(i, 5).join(' ')}L${at(i + 4, 5).join(' ')}L${at(i + 4, 0).join(' ')}V-60H${at(i, 5)[0]}Z"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
const [px, py] = at(5, 1.9), [gx, gy] = at(6, 2.5);
/** The page fell through the floor. */
export const notFound = spot(number('404') + inHole(4, 'page-404', `<g class="sink">${upright(px, py - 48, `<g transform="scale(.76) rotate(-5 33 88)">${lift(rect(3, 2, 66, 92, 5, 'pale') + rect(0, 0, 66, 92, 5) + shape('M0 13V5a5 5 0 0 1 5 -5h56a5 5 0 0 1 5 5v8Z', 'warm') + [0, 1, 2].map((n) => circle(8 + n * 6.5, 6.5, 1.900, 'on')).join('') + photo(8, 20, 50, 26) + rows(8, 53, [44, 50, 34], { h: 3.500, gap: 8 }))}</g>`)}</g>`), { look: 'floor', w: 400, h: 240 });

/** The machine is under the floor, and one wheel has come off. */
export const serverError = spot(number('500') + inHole(4, 'wheel-500', [[16, 'deep'], [11, 'warm-dark'], [7, 'warm-dark'], [3, 'warm']].map(([dy, color]) => onFloor(gx, gy + dy, icon('gear-fill', 0, 0, 84, c(color)))).join('')), { look: 'floor', w: 400, h: 240 });

/** name, title, what happened and what to do, button */
export const states = [
  [nothingFound, 'Nothing found', 'Try another word, or look at all products.', 'Show all'], [noAccess, 'You have no access', 'Ask the owner to let you in.', 'Ask for access'], [noFiles, 'No files yet', 'Drop a file here, or choose one.', 'Choose a file'], [noMessages, 'No messages yet', 'Write the first one.', 'New message'],
  [paymentFailed, 'The card was declined', 'Nothing was charged. Try another card.', 'Use another card'], [allDone, 'All done', 'Nothing is left for today.', 'Plan tomorrow'], [firstProject, 'Start your first project', 'It takes a name, and nothing else.', 'New project'], [noData, 'No numbers yet', 'They appear after the first visit.', 'Add the page'],
  [noPlaces, 'No places saved', 'Save one, and it stands on your map.', 'Find a place'], [inboxZero, 'You read everything', 'New mail appears here.', 'Refresh'], [maintenance, 'We are working on it', 'Back at 14:00. Your data is safe.', 'Tell me when'], [offline, 'You are offline', 'Check the connection. Your changes are kept.', 'Try again'],
];
export const floors = [[notFound, 'This page is gone', 'The address is wrong, or the page was moved.', 'Go to the start page'], [serverError, 'Something broke on our side', 'We know about it. Try again in a few minutes.', 'Try again']];
