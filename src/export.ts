import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './browser.js';
import { pictureNames } from './check.js';
import { readDesign, SIZES, type Size } from './design.js';
import { ToolError } from './output.js';
import { startServer } from './server.js';
import { visitAll } from './visit.js';

/** Saves each page in full length in "export" in the design. "wanted" has entries such as "phone:T1/home.html". */
export async function exportPictures(folder: string, wanted: string[]): Promise<{ folder: string; files: string[] }> {
  const design = readDesign(folder);
  const names = pictureNames(design);
  const chosen = [...new Set(wanted)].map((entry) => {
    const [size, file] = [entry.slice(0, entry.indexOf(':')) as Size, entry.slice(entry.indexOf(':') + 1)];
    const page = design.pages.find((p) => p.file === file && p.exists && p.sizes.includes(size));
    if (!page) throw new ToolError(`There is no picture for "${entry}".`);
    return { page, size, name: `${names.get(page)}-${size === 'phone' ? 'mobile' : size}.png` };
  });
  if (chosen.length === 0) throw new ToolError('No page is chosen.');

  const target = path.join(design.folder, 'export');
  fs.mkdirSync(target, { recursive: true });
  // A link could lead out of the design.
  if (fs.lstatSync(target).isSymbolicLink()) throw new ToolError(`${target} is a link. Pictures are saved only in the design folder.`);

  const { browser } = await launchBrowser();
  try {
    // An own server, so that a page does not load again in the middle of its picture.
    const server = await startServer(design.folder, { reload: false });
    try {
      const results = await visitAll(browser, chosen.map(({ page, size }) => ({
        url: server.address + page.file.split('/').map(encodeURIComponent).join('/'),
        ...SIZES[size], phone: size === 'phone', pictures: 'full', parts: false, motion: false,
      })));
      const files = chosen.map(({ page, name }, i) => {
        const data = results[i].full;
        if (!data) throw new ToolError(`${page.title}: ${results[i].errors.at(-1) ?? 'no picture could be taken'}`);
        return { name, data };
      });
      for (const { name, data } of files) {
        const file = path.join(target, name);
        fs.rmSync(file, { force: true }); // the old one could be a link too
        fs.writeFileSync(file, data);
      }
      return { folder: target, files: files.map(({ name }) => name) };
    } finally {
      await server.close();
    }
  } finally {
    await browser.close();
  }
}
