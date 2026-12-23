/**
 * One small picture of everything in an interior the player can do something with.
 *
 * `OBJECT_BOOTH=http://localhost:<port> pnpm object-pictures`, against a
 * client dev server that is already running. It drives the booth at
 * `apps/client/objects.html`, writes `public/assets/objects/`, and writes
 * which picture is which thing's to `src/hud/around/pictures.json`, which
 * the "Around you" list reads. A file is named by what it shows, so ten
 * dining chairs cost one picture. `--missing` draws only the things that have
 * none yet and leaves the others as they are.
 */

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import sharp from 'sharp';

const BOOTH = process.env['OBJECT_BOOTH'];
if (BOOTH === undefined) throw new Error('Set OBJECT_BOOTH to a running client dev server.');
const OUT = fileURLToPath(new URL('../../apps/client/public/assets/objects/', import.meta.url));
const INDEX = fileURLToPath(
  new URL('../../apps/client/src/hud/around/pictures.json', import.meta.url),
);
/** Shown at 52 px, so this is sharp on a phone that draws three to one. */
const SIZE = 160;
/** Pictures before the page is opened afresh: a software card runs out of room. */
const A_PAGE = 60;
const CHROMIUM = '/opt/pw-browsers/chromium';

interface Booth {
  readonly roomateObjects?: readonly (readonly [id: string, looks: string])[];
  readonly roomateObject?: (id: string) => Promise<string>;
}

const browser = await chromium.launch({
  ...(existsSync(CHROMIUM) ? { executablePath: CHROMIUM } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
try {
  const open = async (): Promise<Page> => {
    const page = await browser.newPage();
    page.on('pageerror', (error) => {
      console.error(error.message);
    });
    await page.goto(`${BOOTH}/objects.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => (globalThis as unknown as Booth).roomateObjects !== undefined);
    return page;
  };
  let page = await open();
  const things = await page.evaluate(() => (globalThis as unknown as Booth).roomateObjects ?? []);
  const missing = process.argv.includes('--missing');
  const index: Record<string, Record<string, string>> = missing
    ? (JSON.parse(await readFile(INDEX, 'utf8')) as Record<string, Record<string, string>>)
    : {};
  const pictures = new Map<string, Buffer>();
  const shot = new Map<string, string>();
  for (const [id, looks] of things) {
    const [home = '', thing = ''] = id.split('/');
    if (missing && index[home]?.[thing] !== undefined) continue;
    let name = shot.get(looks);
    if (name === undefined) {
      if (shot.size > 0 && shot.size % A_PAGE === 0) {
        await page.close();
        page = await open();
      }
      const url = await page.evaluate(
        async (one) => (globalThis as unknown as Booth).roomateObject?.(one) ?? '',
        id,
      );
      const drawn = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
      if (drawn.byteLength === 0) throw new Error(`The booth drew nothing for ${id}.`);
      const picture = await sharp(drawn)
        .resize(SIZE, SIZE, { kernel: 'lanczos3' })
        .webp({ quality: 82, effort: 6 })
        .toBuffer();
      name = createHash('sha256').update(picture).digest('hex').slice(0, 10);
      pictures.set(name, picture);
      shot.set(looks, name);
    }
    index[home] = { ...index[home], [thing]: name };
  }
  if (!missing) await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const [name, picture] of pictures) await writeFile(`${OUT}${name}.webp`, picture);
  await writeFile(INDEX, `${JSON.stringify(index, null, 2)}\n`);
  const total = [...pictures.values()].reduce((sum, one) => sum + one.byteLength, 0);
  console.log(
    `${String(things.length)} things, ${String(pictures.size)} pictures, ${(total / 1024).toFixed(0)} kB.`,
  );
} finally {
  await browser.close();
}
