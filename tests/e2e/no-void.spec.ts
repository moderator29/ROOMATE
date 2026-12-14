/**
 * No void, ever: `docs/QUALITY-BAR.md`, rule four.
 *
 * The founder's screenshot of 14 December showed a shop as a box floating
 * in grey, "like another planet". Every interior now stands in its building
 * on its street (`apps/client/src/scene/Surround.tsx`). This holds it there:
 * the room preview is opened with `?void`, which takes the sky away and
 * clears to magenta, so every magenta pixel is a pixel where nothing is
 * drawn. Below the horizon there must be none, at the playing camera and
 * pulled right back.
 *
 * Screenshots of each go to `docs/screens/interiors/` at every playing size.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/interiors';
const ROW = 'mainland/riverside/market-row';

/** Every interior the world has, by place. */
const PLACES = [
  { tag: 'flat-3b', place: `${ROW}/block-a/number-14/f3/flat-3b` },
  { tag: 'landing-ground', place: `${ROW}/block-a/number-14/f0` },
  { tag: 'landing-fifth', place: `${ROW}/block-a/number-14/f5` },
  { tag: 'green-crate', place: `${ROW}/block-d/green-crate` },
  { tag: 'the-mend', place: `${ROW}/block-i/the-mend` },
  { tag: 'the-long-night', place: `${ROW}/fairlight-square/the-long-night` },
  /* The Overnight, the city hotel (Lane 27, `docs/design/LEISURE.md`). */
  { tag: 'overnight-lobby', place: `${ROW}/block-j/the-overnight/f0` },
  { tag: 'overnight-floor-9', place: `${ROW}/block-j/the-overnight/f9` },
  { tag: 'overnight-room-904', place: `${ROW}/block-j/the-overnight/f9/room-904` },
  { tag: 'overnight-roof', place: `${ROW}/block-j/the-overnight/roof` },
] as const;

/** The playing camera, and the widest the camera ladder goes. */
const VIEWS = [
  { tag: 'play', query: '' },
  { tag: 'wide', query: '&distance=24' },
] as const;

/** Share of the lower part of the frame that is magenta. */
async function voidShare(page: Page, shot: Buffer): Promise<number> {
  return page.evaluate(async (base64: string) => {
    const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (context === null) return 1;
    context.drawImage(bitmap, 0, 0);
    /* Below the horizon: the lower 55% of the frame. */
    const top = Math.floor(bitmap.height * 0.45);
    const data = context.getImageData(0, top, bitmap.width, bitmap.height - top).data;
    let magenta = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      if (r > 235 && b > 235 && g < 30) magenta += 1;
    }
    return magenta / (data.length / 4);
  }, shot.toString('base64'));
}

for (const { tag, place } of PLACES) {
  for (const view of VIEWS) {
    test(`${tag} never floats in void (${view.tag})`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'phone-upright', 'Upright shows the rotate card.');
      test.setTimeout(120_000);
      await mkdir(OUT, { recursive: true });
      await page.goto(`/?room&void&place=${place}${view.query}`);
      await page.waitForSelector('[data-testid="house-scene"] canvas');
      /* Models and the merged city settle in their own time under software rendering. */
      await page.waitForTimeout(6000);
      const probe = await page.screenshot();
      expect(await voidShare(page, probe), `${tag} shows void`).toBe(0);
      /* The photograph is taken with the sky back on, as a player sees it. */
      await page.goto(`/?room&place=${place}${view.query}`);
      await page.waitForSelector('[data-testid="house-scene"] canvas');
      await page.waitForTimeout(6000);
      await page.screenshot({ path: `${OUT}/${tag}-${view.tag}-${testInfo.project.name}.png` });
    });
  }
}
