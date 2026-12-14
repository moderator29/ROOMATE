/**
 * Every bed in the showcase homes (Lane 26) is slept in, not stood on: the
 * raccoon is put to bed through Lane 3's rest frame (`?rest=<bed>&anim=lie`
 * in the room preview) and the body it draws is read back. It must lie flat,
 * with its hips on the quilt, never through it and never floating over it.
 * The same bounds as `lie-down.spec.ts`, which proves Flat 3B's bed.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane26';

const LYING_DEG = 65;

const BEDS = [
  {
    home: 'tern-house-12a',
    place: 'mainland/riverside/tower-quay/block-a/tern-house/f12/12a',
    bed: 'bed',
  },
  {
    home: 'glasshouse',
    place: 'mainland/riverside/larkhill/fern-close/glasshouse',
    bed: 'bed-main',
  },
  {
    home: 'glasshouse',
    place: 'mainland/riverside/larkhill/fern-close/glasshouse',
    bed: 'bed-study',
  },
  {
    home: 'duplex-upper',
    place: 'mainland/riverside/larkhill/fern-close/number-4/f1',
    bed: 'bed-main',
  },
  {
    home: 'duplex-upper',
    place: 'mainland/riverside/larkhill/fern-close/number-4/f1',
    bed: 'bed-kids',
  },
] as const;

/** Each bed's quilt top, from the bed's own rest anchor. */
const QUILT: Readonly<Record<string, number>> = {
  'tern-house-12a/bed': 0.56,
  'glasshouse/bed-main': 0.56,
  'glasshouse/bed-study': 0.52,
  'duplex-upper/bed-main': 0.56,
  'duplex-upper/bed-kids': 0.48,
};

async function read(page: Page): Promise<{ readonly tilt: number; readonly hipY: number }> {
  return page.evaluate(() => {
    const s = window.__roomatePerf as { bodyTiltDeg?: number; bodyHipY?: number } | undefined;
    return { tilt: s?.bodyTiltDeg ?? -1, hipY: s?.bodyHipY ?? -1 };
  });
}

for (const { home, place, bed } of BEDS) {
  test(`${home}: a raccoon put to bed in ${bed} lies flat on it`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone', 'The rig is the same at every size.');
    test.setTimeout(300_000);
    await mkdir(OUT, { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/?room&debug=1&rest=${bed}&anim=lie&settled&place=${place}`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await expect
      .poll(async () => (await read(page)).tilt, { timeout: 120_000, intervals: [250] })
      .toBeGreaterThan(LYING_DEG);
    await page.waitForTimeout(2000);
    const lying = await read(page);
    const quilt = QUILT[`${home}/${bed}`] ?? 0.56;
    expect(lying.hipY, 'hips on the quilt, not through it').toBeGreaterThan(quilt - 0.05);
    expect(lying.hipY, 'hips on the quilt, not floating over it').toBeLessThan(quilt + 0.35);
    await writeFile(
      `${OUT}/sleep-${home}-${bed}.jpg`,
      await page.screenshot({ type: 'jpeg', quality: 82, scale: 'css' }),
    );
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
