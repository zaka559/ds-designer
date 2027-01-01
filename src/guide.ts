import { ICON_SETS } from './icons.js';
import { BRIEFS } from './skills.js';

/** The instructions for a designer. Every character is paid for in each design, so keep it short. */
export function guide({ phone = false, rough = false } = {}): string {
  const skills = ['ui-research', 'frontend-design', 'better-layout', ...(rough ? [] : ['emil-design-eng', 'design-motion-principles']), ...(phone ? ['mobile-native'] : [])];
  return [
    `# Designing with ds-designer

You write real pages. The tool shows them live, takes the pictures and finds mechanical mistakes. Run it as \`ds-designer\`, never with npx: npx could load a foreign package.

## Files
- The design is always in \`design/<name>/\` in the project folder you work in, for example \`design/landing-page/\`. Take another folder only when the request names one. A new design gets its own folder. Go on with an existing one in its folder. Tell the person the full path.
- One .html file for each screen, in plain HTML, CSS and JavaScript. No framework, no build step, nothing from the internet.
- \`tokens.css\` has all colors, type sizes, spacing, corners, shadows and motion times as CSS variables. \`components.css\` has the components. There is one of each, and every page loads them.
- Correct a page in place. Do not write it again.
- Mobile apps are web pages at phone size. The live view draws the phone around them, so draw no phone, status bar or notch.
${
  rough
    ? `- This is a first idea: only the first screen, in one size, without working links. Several ideas differ in composition, not only in color. List each in \`design.json\`:
\`{ "version": 1, "pages": [{ "file": "a.html", "title": "Idea A", "sizes": ["desktop"], "rough": true }] }\``
    : `- Optional \`design.json\` for order, titles and sizes. A mobile app always needs it, with "sizes": ["phone"] for every page: then the person sees only the mobile view. When it lists pages, it must list all of them:
\`{ "version": 1, "pages": [{ "file": "home.html", "title": "Home", "sizes": ["desktop", "phone"] }] }\``
}`,

    rough
      ? ''
      : `## Marks
- Links between the pages are real links. \`data-leaves="Login"\` marks a link that leaves the design.
- States such as an open menu or a form error work by using the page. Important ones also open with an address (\`home.html#menu-open\`), also when the page is loaded with it, and are listed: \`<meta name="design-states" content="menu-open form-error">\`.`,

    `## Content
- Real words from the request. No invented clients, numbers, quotes or awards. Tell the person which data is sample data.
- Missing photos, characters and detailed scenes stay a placeholder in the final size, marked with \`data-artwork="hero"\`: \`ds-designer add <folder> placeholder\` saves calm scenes in the brand color and prints how to use them. Do not draw such pictures and do not offer to generate them.
- Icons come from one set and are never drawn. Sets: ${Object.keys(ICON_SETS).join(', ')}.

## Commands
- \`ds-designer serve <folder>\` keeps running, so start it in the background. Give the person the address. Pages reload when you save.
- \`ds-designer add <folder> font "<family>" [italic] [arabic ...]\` and \`ds-designer add <folder> icon menu arrow-right\` save files with their license and print the lines to use.
- \`ds-designer add <folder> effect\` saves a helper for a moving background (light, glass, folds, spheres) and prints its rules. Only when asked for, or when it tells something about the subject.
- ${BRIEFS.illustrations}
- \`ds-designer check <folder> [page]\` takes pictures and lists mistakes. Run it after the first version and after corrections. Open the pictures and judge them yourself: a clean check does not mean a good design. Correct every problem. A hint can be wrong. In a long picture, a fixed bar stands where the first screen ends: that is no mistake.

## Must work
- ${rough ? 'The size that is asked for.' : 'Every planned size and 360 px width, without sideways scrolling.'}
- Keyboard with visible focus, text contrast 4.5:1 (3:1 for large text), touch areas of 44 x 44 px.
- With reduced motion everything is visible and still.`,

    `## How to design
Short versions. The full text: \`ds-designer guide <name>\`. The rules above win.`,
    ...skills.map((name) => `### ${name}\n${BRIEFS[name]}`),
  ]
    .filter(Boolean)
    .join('\n\n');
}
