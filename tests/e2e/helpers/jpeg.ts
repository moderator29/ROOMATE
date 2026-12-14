/**
 * Screenshots kept in the repository are JPEG, at most 1280 wide, so a full
 * reshoot replaces files in place and never grows history by tens of MB.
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
