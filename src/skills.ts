import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesIn, isInside } from './design.js';
import { ToolError } from './output.js';

export const PACKAGE = fileURLToPath(new URL('../', import.meta.url));
const SKILLS = path.join(PACKAGE, 'skills');

/** Short versions for the guide. Change one when its skill in skills.lock.json gets a new version. */
export const BRIEFS: Record<string, string> = {
  'ui-research': `Settle the one question the design turns on.
- Look at 2-4 references that solve the same problem well, and at the WAI-ARIA pattern. Never state a value that you did not check.
- What everyone does is a convention: follow it. Take the reason, not the look.
- Only look: no accounts, no forms, no installs.`,

  'frontend-design': `Make deliberate choices for this subject and audience. What the request says always wins.
- First write a compact plan: 4-6 named colors, typefaces with their roles and a clear scale, one layout idea, and what makes this page its own. If it would fit any similar page, revise it.
- Open with the most characteristic thing of the subject. Spend boldness in one place and keep the rest quiet. Remove one decoration before you finish.
- Number things only when they are a sequence. Use borders, labels and dividers only when they tell something.
- Avoid generated-looking defaults unless asked for: cream background with serif and terracotta; near-black with one neon accent; identical rounded cards with the same grey shadow; gradient decoration; all-caps labels above headings; one emphasized word in a headline; middle-dot lists; arrows on links.
- Lines under 80 characters. A button says what happens ("Save changes"). Errors say what went wrong and how to fix it. Empty screens invite an action.`,

  'better-layout': `A layout must hold when it is resized, translated or filled with long words.
- Group with space first, then background shapes, lines last. The gap between groups is at least twice the gap inside.
- Few shared edges, everything on them. Same spacing step for each level.
- One primary action per view. Controls must not look like the text beside them.
- Breakpoints come from the content, not from devices. Container queries for components.
- Icons and avatars: flex-shrink: 0. Text beside them: min-width: 0. Tracks: minmax(0, 1fr). Never width: 100vw.
- min-height instead of a fixed height for boxes with text; rows may wrap.
- Visual order is the DOM order. Hidden content needs a visible hint, such as the next card peeking 16-32px.
- Sticky header: set scroll-padding-block-start to its height.`,

  'emil-design-eng': `Decide first whether something should move at all.
- Used all day or from the keyboard: no animation. No purpose, no motion.
- Animate transform and opacity only, never "transition: all", never from scale(0).
- Entering and leaving: ease-out, cubic-bezier(0.23, 1, 0.32, 1). Never ease-in. Press 100-160ms, dropdown 150-250ms, dialog 200-500ms, the rest under 300ms.
- Pressable elements react: scale(0.97). Reduced motion: keep opacity, drop movement.`,

  'design-motion-principles': `Motion of the page itself.
- One planned moment for a page, not an entrance for everything. Text and navigation are there at once.
- Avoid what looks generated: one fade-in for all sections, pulsing dots, hover zoom on every card, bounce on menus.
- CSS recipes: its file references/motion-cookbook.md.`,

  'shader-glsl': `Recipes for noise, liquid, color palettes and clean shapes: \`ds-designer guide shader-glsl/references/glsl-cookbook.md\`
- Its u_time is t, its u_resolution is size, and vUv is gl_FragCoord.xy / size. The first line of the shader and these uniforms come from the helper.
- Leave out its three.js, its addresses on the internet and its image transitions: they do not work here.
- Its "warped" gives noisy grain as it is written. For calm liquid, use 0.7 instead of 4.0 and 3 octaves in fbm instead of 6. That is also much faster.`,

  // The tool's own skill, so it is not in skills.lock.json.
  illustrations: `\`ds-designer add <folder> illustration\` saves parts for pictures in the brand color and prints how to use them: moving ones that explain a feature, and small ones for empty screens, errors and 404.`,

  'mobile-native': `It must feel like an app and not like a website in a browser.
- viewport line with viewport-fit=cover; pad bars and sheets with env(safe-area-inset-*). Never forbid zoom.
- App screens: 100dvh. First screens of a landing page: 100svh. Never 100vh.
- Inputs at least 16px, else the phone zooms in. Set type, inputmode and enterkeyhint.
- Hover styles only inside @media (hover: hover) and (pointer: fine). Every control has an :active state; only then remove -webkit-tap-highlight-color.
- touch-action: manipulation on controls, user-select: none on controls and never on content.
- Main actions in reach of the thumb, tap areas at least 44 x 44px. Scroll areas inside: overscroll-behavior: contain. Carousels: scroll-snap.
- theme-color matches the top of the page.`,
};

/** "better-layout" is its SKILL.md, "better-layout/reporting.md" another file of it. */
export function readSkill(ref: string): string {
  const [name, ...rest] = ref.replaceAll('\\', '/').split('/');
  if (!Object.hasOwn(BRIEFS, name)) throw new ToolError(`Unknown skill "${name}". Skills: ${Object.keys(BRIEFS).join(', ')}`);
  const folder = path.join(SKILLS, name);
  const file = rest.join('/') || 'SKILL.md';
  if (!isInside(file) || !filesIn(folder, /./).includes(file)) throw new ToolError(`${name} has no file "${file}". Files: ${filesIn(folder, /./).join(', ')}`);
  return fs.readFileSync(path.join(folder, file), 'utf8');
}

/** The same value as in ds-factory, so that both locks can be compared. */
export function skillHash(name: string): string {
  const sha = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
  const folder = path.join(SKILLS, name);
  const files = Object.fromEntries(
    filesIn(folder, /./)
      .sort()
      .map((file) => [file, sha(fs.readFileSync(path.join(folder, file), 'utf8').replace(/\r\n?/g, '\n'))]),
  );
  return sha(JSON.stringify({ files }));
}
