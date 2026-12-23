/**
 * One small picture of every good the shops sell, for the shop's list and the
 * bag.
 *
 * `OBJECT_BOOTH=http://localhost:<port> pnpm goods-pictures`, against a client
 * dev server that is already running. It drives the booth at
 * `apps/client/objects.html` and writes `public/media/goods/<id>.webp`, one
 * camera and one light for all of them, on nothing. With ids after it, only
 * those are taken; `GOODS_OUT` and `GOODS_SIZE` are for trying a size.
 */

import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import sharp from 'sharp';

const BOOTH = process.env['OBJECT_BOOTH'];
if (BOOTH === undefined) throw new Error('Set OBJECT_BOOTH to a running client dev server.');
const OUT =
  process.env['GOODS_OUT'] ??
  fileURLToPath(new URL('../../apps/client/public/media/goods/', import.meta.url));
/** Shown at 48 px, so this is sharp on a phone that draws two to one, and close to it on three. */
const SIZE = Number(process.env['GOODS_SIZE'] ?? 128);
/** Pictures before the page is opened afresh: a software card runs out of room. */
const A_PAGE = 60;
const CHROMIUM = '/opt/pw-browsers/chromium';

interface Booth {
  readonly roomateShopGoods?: readonly string[];
  readonly roomateShopGood?: (id: string) => Promise<string>;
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
    await page.waitForFunction(() => (globalThis as unknown as Booth).roomateShopGoods !== undefined);
    return page;
  };
  let page = await open();
  const all = await page.evaluate(() => (globalThis as unknown as Booth).roomateShopGoods ?? []);
  const asked = process.argv.slice(2);
  const unknown = asked.filter((id) => !all.includes(id));
  if (unknown.length > 0) throw new Error(`No goods by these ids: ${unknown.join(', ')}`);
  const wanted = asked.length === 0 ? all : asked;
  await mkdir(OUT, { recursive: true });
  let total = 0;
  for (const [i, id] of wanted.entries()) {
    if (i > 0 && i % A_PAGE === 0) {
      await page.close();
      page = await open();
    }
    const url = await page.evaluate(
      async (one) => (globalThis as unknown as Booth).roomateShopGood?.(one) ?? '',
      id,
    );
    const drawn = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    if (drawn.byteLength === 0) throw new Error(`The booth drew nothing for ${id}.`);
    const picture = await sharp(drawn)
      .resize(SIZE, SIZE, { kernel: 'lanczos3' })
      .webp({ quality: 80, effort: 6 })
      .toBuffer();
    await writeFile(`${OUT}/${id}.webp`, picture);
    total += picture.byteLength;
  }
  console.log(
    `${String(wanted.length)} pictures, ${(total / 1024).toFixed(0)} kB, ${(total / wanted.length / 1024).toFixed(1)} kB each.`,
  );
} finally {
  await browser.close();
}
