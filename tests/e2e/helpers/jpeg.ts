/**
 * Screenshots kept in the repository are JPEG, at most 1280 wide, so a full
 * reshoot replaces files in place and never grows history by tens of MB
 * (the disk filled on 14 December, and every PNG went).
 */

import sharp from 'sharp';
import type { Page } from '@playwright/test';

export const SHOT_WIDTH = 1280;
export const SHOT_QUALITY = 72;

/** Shoot the page and write it as `path` (a .jpg), scaled down to SHOT_WIDTH. */
export async function shootJpeg(page: Page, path: string): Promise<void> {
  const png = await page.screenshot();
  await sharp(png)
    .resize({ width: SHOT_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: SHOT_QUALITY, mozjpeg: true })
    .toFile(path);
}

/** A screenshot as a JPEG no wider than `SHOT_WIDTH`, scaled in the page itself. */
export async function asJpeg(page: Page, shot: Buffer): Promise<Buffer> {
  const base64 = await page.evaluate(
    async ({ png, max }: { png: string; max: number }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const scale = Math.min(1, max / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82).split(',')[1] ?? '';
    },
    { png: shot.toString('base64'), max: SHOT_WIDTH },
  );
  return Buffer.from(base64, 'base64');
}
