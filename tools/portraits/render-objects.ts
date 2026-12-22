/**
 * One small picture of everything in an interior the player can do something with.
 *
 * `OBJECT_BOOTH=http://localhost:<port> pnpm object-pictures`, against a
 * client dev server that is already running. It drives the booth at
 * `apps/client/objects.html`, writes `public/assets/objects/`, and writes
 * which picture is which thing's to `src/hud/around/pictures.json`, which
 * the "Around you" list reads. A file is named by what it shows, so ten
 * dining chairs cost one picture.
 */

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const BOOTH = process.env['OBJECT_BOOTH'];
if (BOOTH === undefined) throw new Error('Set OBJECT_BOOTH to a running client dev server.');
const OUT = fileURLToPath(new URL('../../apps/client/public/assets/objects/', import.meta.url));
const INDEX = fileURLToPath(
  new URL('../../apps/client/src/hud/around/pictures.json', import.meta.url),
);
/** Shown at 52 px, so this is sharp on a phone that draws three to one. */
const SIZE = 160;
const CHROMIUM = '/opt/pw-browsers/chromium';

interface Booth {
  readonly roomateObjects?: readonly string[];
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
  const page = await browser.newPage();
  page.on('pageerror', (error) => {
    console.error(error.message);
  });
  await page.goto(`${BOOTH}/objects.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => (globalThis as unknown as Booth).roomateObjects !== undefined);
  const ids = await page.evaluate(() => (globalThis as unknown as Booth).roomateObjects ?? []);
  const index: Record<string, Record<string, string>> = {};
  const pictures = new Map<string, Buffer>();
  for (const id of ids) {
    const url = await page.evaluate(
      async (one) => (globalThis as unknown as Booth).roomateObject?.(one) ?? '',
      id,
    );
    const picture = await sharp(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
      .resize(SIZE, SIZE, { kernel: 'lanczos3' })
      .webp({ quality: 82, effort: 6 })
      .toBuffer();
    const name = createHash('sha256').update(picture).digest('hex').slice(0, 10);
    pictures.set(name, picture);
    const [home = '', thing = ''] = id.split('/');
    index[home] = { ...index[home], [thing]: name };
  }
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const [name, picture] of pictures) await writeFile(`${OUT}${name}.webp`, picture);
  await writeFile(INDEX, `${JSON.stringify(index, null, 2)}\n`);
  const total = [...pictures.values()].reduce((sum, one) => sum + one.byteLength, 0);
  console.log(
    `${String(ids.length)} things, ${String(pictures.size)} pictures, ${(total / 1024).toFixed(0)} kB.`,
  );
} finally {
  await browser.close();
}
