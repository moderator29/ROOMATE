/**
 * The showcase homes (Lane 26), shot at every playing size by day and by
 * night, and held to the no-void rule (`docs/QUALITY-BAR.md` rule four):
 * opened with `?void`, the sky is taken away and the clear colour is
 * magenta, so a magenta pixel below the horizon is a home floating in
 * nothing. Shots go to `docs/screens/lane26/` as JPEG, beside the
 * references named in `docs/design/HOMES.md`.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane26';

const HOMES = [
  {
    tag: 'tern-house-12a',
    place: 'mainland/riverside/tower-quay/block-a/tern-house/f12/12a',
    /* The studio is one room: the camera's own aim, the middle, shows it. */
    focus: '',
  },
  {
    tag: 'glasshouse',
    place: 'mainland/riverside/larkhill/fern-close/glasshouse',
    /* The living room by the glass, where a player spends the evening. */
    focus: '&focus=5.2,2.6',
  },
  {
    tag: 'duplex-ground',
    place: 'mainland/riverside/larkhill/fern-close/number-4/f0',
    /* The living room and the kitchen island, the open side of the plan. */
    focus: '&focus=6.4,2.4',
  },
  {
    tag: 'duplex-upper',
    place: 'mainland/riverside/larkhill/fern-close/number-4/f1',
    /* The children's room and the upstairs hall. */
    focus: '&focus=9.4,2.6',
  },
] as const;

/** Day at the playing camera, day pulled back, and night. */
const VIEWS = [
  { tag: 'day', query: '&hours=11' },
  { tag: 'day-wide', query: '&hours=11&distance=13' },
  { tag: 'night', query: '&hours=21' },
] as const;

/** The widest a shot is kept, in pixels: the screens folder is JPEG, 1280 wide at most. */
const MAX_WIDTH = 1280;

/** A screenshot as a JPEG no wider than `MAX_WIDTH`, scaled in the page itself. */
async function asJpeg(page: Page, shot: Buffer): Promise<Buffer> {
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
    { png: shot.toString('base64'), max: MAX_WIDTH },
  );
  return Buffer.from(base64, 'base64');
}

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

for (const { tag, place, focus } of HOMES) {
  for (const view of VIEWS) {
    test(`${tag} is furnished and never floats in void (${view.tag})`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name === 'phone-upright', 'Upright shows the rotate card.');
      test.setTimeout(120_000);
      await mkdir(OUT, { recursive: true });
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`/?room&void&place=${place}${view.query}${focus}`);
      await page.waitForSelector('[data-testid="house-scene"] canvas');
      await page.waitForTimeout(6000);
      expect(await voidShare(page, await page.screenshot()), `${tag} shows void`).toBe(0);
      await page.goto(`/?room&place=${place}${view.query}${focus}`);
      await page.waitForSelector('[data-testid="house-scene"] canvas');
      await page.waitForTimeout(6000);
      await writeFile(
        `${OUT}/${tag}-${view.tag}-${testInfo.project.name}.jpg`,
        await asJpeg(page, await page.screenshot()),
      );
      expect(errors).toEqual([]);
    });
  }
}
