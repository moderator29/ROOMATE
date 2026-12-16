/**
 * A screenshot written the way the repository keeps them: JPEG, quality 72,
 * at most 1280 pixels wide (DECISIONS, 14 December: PNG shots were adding
 * tens of megabytes a night to a history that cannot be shrunk).
 *
 * The picture is taken at CSS scale, and anything wider than 1280 is scaled
 * down in the page's own canvas, so no image library is needed here.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Locator, Page } from '@playwright/test';

const MAX_WIDTH = 1280;
const QUALITY = 72;

export async function jpegShot(page: Page, path: string, target?: Locator): Promise<void> {
  const options = { type: 'jpeg', quality: QUALITY, scale: 'css' } as const;
  const take = (): Promise<Buffer> =>
    target === undefined ? page.screenshot(options) : target.screenshot(options);
  /* Once more on a failed capture: a loaded software renderer sometimes drops one. */
  const shot = await take().catch(async () => take());
  const width = shot.readUInt16BE(findSof(shot) + 7);
  const out =
    width <= MAX_WIDTH
      ? shot
      : Buffer.from(
          await page.evaluate(
            async ({ data, max, quality }) => {
              const img = new Image();
              img.src = `data:image/jpeg;base64,${data}`;
              await img.decode();
              const scale = max / img.naturalWidth;
              const canvas = document.createElement('canvas');
              canvas.width = max;
              canvas.height = Math.round(img.naturalHeight * scale);
              canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
              return canvas.toDataURL('image/jpeg', quality / 100).split(',')[1] ?? '';
            },
            { data: shot.toString('base64'), max: MAX_WIDTH, quality: QUALITY },
          ),
          'base64',
        );
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, out);
}

/** Where the JPEG's frame header starts (SOF0 or SOF2), which holds its size. */
function findSof(jpeg: Buffer): number {
  for (let at = 2; at < jpeg.length - 9; at += 1) {
    if (jpeg[at] === 0xff && (jpeg[at + 1] === 0xc0 || jpeg[at + 1] === 0xc2)) return at;
  }
  return 0;
}
