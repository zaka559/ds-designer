export interface Measured {
  errors: string[];
  hints: string[];
  links: Array<{ text: string; href: string; leaves: boolean }>;
  anchors: string[];
  height: number;
}

/** Runs in the page, so it can only use what is inside of it. */
export function measure(p: { width: number; phone: boolean; hints: boolean }): Measured {
  const errors: string[] = [];
  const hints: string[] = [];
  const root = document.documentElement;
  const all = [...document.body.querySelectorAll<HTMLElement>('*')].filter((el) => !/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(el.tagName));
  const short = (text: string): string => {
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > 40 ? `${clean.slice(0, 39)}…` : clean;
  };
  const one = (el: Element): string => (el.id ? `#${el.id}` : el.classList.length ? `.${el.classList[0]}` : el.tagName.toLowerCase());
  const nameOf = (el: Element): string => (el.id || !el.parentElement || el.parentElement === document.body ? one(el) : `${one(el.parentElement)} > ${one(el)}`);
  const visible = (el: Element): boolean => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };

  /** Not hidden by a closed or very small box around it. */
  const shown = (el: Element, box: DOMRect): boolean => {
    for (let up: Element | null = el; up && up !== document.body; up = up.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(up);
      if (!/hidden|clip/.test(overflowX + overflowY)) continue;
      const b = up.getBoundingClientRect();
      if (b.width < 3 || b.height < 3 || box.right <= b.left || box.left >= b.right || box.bottom <= b.top || box.top >= b.bottom) return false;
    }
    return true;
  };

  // Empty page
  const media = 'img, svg, canvas, video, input, button, [data-artwork]';
  if (!document.body.innerText.trim() && ![...document.body.querySelectorAll(media)].some(visible)) errors.push('the page is empty');

  // Too wide. The width that was asked for counts, because a phone zooms out and then says another one.
  const clips = (el: Element): boolean => /hidden|clip/.test(getComputedStyle(el).overflowX);
  if (root.scrollWidth > p.width + 1) {
    const scrolls = (el: Element): boolean => getComputedStyle(el).overflowX !== 'visible';
    const right = (el: Element): number => el.getBoundingClientRect().right + scrollX;
    const inScroller = (el: Element): boolean => {
      for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) if (scrolls(up)) return true;
      return false;
    };
    const outside = all.filter((el) => right(el) > p.width + 1 && visible(el) && !inScroller(el));
    // The first element that breaks out, not everything in it. A long word breaks out without a box of its own.
    let causes = outside.filter((el) => !outside.includes(el.parentElement!));
    if (!causes.length) causes = all.filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !scrolls(el) && ![...el.children].some((c) => c.scrollWidth > c.clientWidth + 1));
    const list = [...new Set(causes.map(nameOf))].slice(0, 3).join(', ');
    const text = `${root.scrollWidth} px wide.${list ? ` Too wide: ${list}` : ''}`;
    if (clips(root) || clips(document.body)) hints.push(`the page hides what is too wide: ${text}`);
    else errors.push(text);
  }

  const links = [...document.querySelectorAll('a[href], area[href]')].map((a) => ({
    text: short(a.getAttribute('aria-label') ?? (a.textContent || a.querySelector('img')?.alt || a.getAttribute('alt') || '')),
    href: a.getAttribute('href')!,
    leaves: a.closest('[data-leaves]') !== null,
  }));
  const anchors = [...document.querySelectorAll('[id], a[name]')].flatMap((el) => [el.id, el.getAttribute('name') ?? '']).filter(Boolean);
  const done = (): Measured => ({ errors, hints: [...new Set(hints)], links, anchors, height: root.scrollHeight });
  if (!p.hints) return done();

  // Text with its lines
  const texts: Array<{ el: HTMLElement; text: string; lines: DOMRect[] }> = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode() && texts.length < 3000) {
    const node = walker.currentNode, el = node.parentElement!;
    if (!node.textContent!.trim() || !all.includes(el) || !visible(el) || el.closest('[aria-hidden="true"]')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    texts.push({ el, text: short(node.textContent!), lines: [...range.getClientRects()].filter((r) => r.width > 0 && shown(el, r)) });
  }

  // Text that is cut off. Text that is completely outside is not in "lines": it is hidden on purpose, for example the next slide.
  for (const { el, text, lines } of texts) {
    let box: Element | null = el;
    while (box && box !== document.body && getComputedStyle(box).overflowX === 'visible' && getComputedStyle(box).overflowY === 'visible') box = box.parentElement;
    if (!box || box === document.body) continue;
    const style = getComputedStyle(box), b = box.getBoundingClientRect();
    const cut = lines.some((l) => {
      const sideways = /hidden|clip/.test(style.overflowX) && (l.right > b.right + 2 || l.left < b.left - 2);
      const upright = /hidden|clip/.test(style.overflowY) && (l.bottom > b.bottom + l.height * 0.35 || l.top < b.top - l.height * 0.35);
      return sideways || upright;
    });
    if (cut) hints.push(`text is cut off: "${text}" in ${nameOf(box)}`);
  }

  // Contrast, only where the background is one plain color
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const known = new Map<string, number[]>();
  const rgba = (color: string): number[] => {
    if (!known.has(color)) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      known.set(color, [...pen.getImageData(0, 0, 1, 1).data]);
    }
    return known.get(color)!;
  };
  const light = ([r, g, b]: number[]): number => {
    const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const pictures = all
    .filter((el) => /^(IMG|VIDEO|CANVAS|svg|PICTURE)$/.test(el.tagName) || /url|gradient/.test(getComputedStyle(el).backgroundImage))
    .map((el) => ({ el, box: el.getBoundingClientRect() }));
  const plainBehind = (el: Element): number[] | undefined => {
    for (let up: Element | null = el; up; up = up.parentElement) {
      const style = getComputedStyle(up);
      if (style.backgroundImage !== 'none' || style.opacity !== '1' || style.mixBlendMode !== 'normal' || style.filter !== 'none') return undefined;
      const color = rgba(style.backgroundColor);
      if (color[3] === 255) return color;
      if (color[3] > 0) return undefined; // see-through: the mixed color is not known
    }
    return [255, 255, 255, 255];
  };
  for (const { el, text, lines } of texts) {
    if (!lines.length || el.closest(':disabled, [aria-disabled="true"]')) continue;
    const back = plainBehind(el), style = getComputedStyle(el), front = rgba(style.color);
    if (!back || front[3] < 255) continue;
    if (pictures.some(({ el: pic, box }) => !pic.contains(el) && !el.contains(pic) && lines.some((l) => l.left < box.right && l.right > box.left && l.top < box.bottom && l.bottom > box.top))) continue;
    const a = light(front), b = light(back);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = parseFloat(style.fontSize), large = px >= 24 || (px >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) hints.push(`low contrast ${ratio.toFixed(1)}:1: "${text}" in ${nameOf(el)}`);
  }

  // Small buttons on a phone
  if (p.phone) {
    for (const el of all) {
      if (!el.matches('button, select, textarea, summary, input:not([type="hidden"]), a[href], [role="button"]') || !visible(el) || !shown(el, el.getBoundingClientRect())) continue;
      const parent = el.parentElement!;
      const inText = el.tagName === 'A' && [...parent.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
      const target = el.closest('label') ?? el;
      const { width, height } = target.getBoundingClientRect();
      const label = short(el.getAttribute('aria-label') ?? el.textContent ?? '');
      if (!inText && (width < 43.5 || height < 43.5)) hints.push(`small to touch, ${Math.round(width)} x ${Math.round(height)} px: ${nameOf(el)}${label ? ` "${label}"` : ''}`);
    }
  }

  // Uneven gaps between at least three neighbours of the same kind in one row or column
  for (const el of all) {
    const kids = [...el.children].filter(visible);
    if (kids.length < 3 || el.closest('svg') || [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())) continue;
    if (new Set(kids.map((k) => `${k.tagName}.${k.classList[0] ?? ''}`)).size > 1 || kids.some((k) => /absolute|fixed/.test(getComputedStyle(k).position))) continue;
    const boxes = kids.map((k) => k.getBoundingClientRect());
    const pairs = boxes.slice(1).map((b, i) => [boxes[i], b]);
    const row = pairs.every(([a, b]) => b.left >= a.right - 1 && b.top < a.bottom && b.bottom > a.top);
    const column = pairs.every(([a, b]) => b.top >= a.bottom - 1 && b.left < a.right && b.right > a.left);
    if (!row && !column) continue;
    const gaps = pairs.map(([a, b]) => Math.round(row ? b.left - a.right : b.top - a.bottom));
    if (Math.max(...gaps) - Math.min(...gaps) > 2) hints.push(`uneven gaps ${gaps.slice(0, 6).join(', ')} px in ${nameOf(el)}`);
  }
  return done();
}
