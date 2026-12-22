/**
 * One small picture of everything in a home the player can do something with.
 *
 * `OBJECT_BOOTH=http://localhost:<port> pnpm object-pictures [kind ...]`,
 * against a client dev server that is already running. It drives the booth at
 * `apps/client/objects.html` and writes `public/assets/objects/<kind>.webp`,
 * which the "Around you" list shows (`apps/client/src/hud/around/pictures.ts`).
 */

import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const BOOTH = process.env['OBJECT_BOOTH'];
if (BOOTH === undefined) throw new Error('Set OBJECT_BOOTH to a running client dev server.');
const ONLY = process.argv.slice(2);
const OUT = fileURLToPath(new URL('../../apps/client/public/assets/objects/', import.meta.url));
/** Shown at 52 px, so this is sharp on a phone that draws three to one. */
const SIZE = 160;
const CHROMIUM = '/opt/pw-browsers/chromium';

interface Booth {
  readonly roomateObjects?: readonly string[];
  readonly roomateObject?: (kind: string) => Promise<string>;
}

await mkdir(OUT, { recursive: true });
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
  const kinds = await page.evaluate(() => (globalThis as unknown as Booth).roomateObjects ?? []);
  let total = 0;
  for (const kind of kinds.filter((one) => ONLY.length === 0 || ONLY.includes(one))) {
    const url = await page.evaluate(
      async (one) => (globalThis as unknown as Booth).roomateObject?.(one) ?? '',
      kind,
    );
    const picture = await sharp(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
      .resize(SIZE, SIZE, { kernel: 'lanczos3' })
      .webp({ quality: 82, effort: 6 })
      .toBuffer();
    await writeFile(`${OUT}${kind}.webp`, picture);
    total += picture.byteLength;
  }
  console.log(`${String(kinds.length)} kinds, ${(total / 1024).toFixed(0)} kB written.`);
} finally {
  await browser.close();
}
