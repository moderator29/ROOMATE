/**
 * The interior kit, shot room by room: Flat 3B and the Mend at every playing
 * size, by day and by night, at the playing camera. Proof for
 * `docs/design/INTERIOR-KIT.md`; the shots go to `docs/screens/interiors/kit/`.
 */

import { mkdir } from 'node:fs/promises';
import { test } from '@playwright/test';

const OUT = 'docs/screens/interiors/kit';
const ROW = 'mainland/riverside/market-row';
const FLAT = `${ROW}/block-a/number-14/f3/flat-3b`;
const MEND = `${ROW}/block-i/the-mend`;

const SHOTS = [
  { tag: 'flat-living', place: FLAT, focus: '4.6,2.6' },
  { tag: 'flat-kitchen', place: FLAT, focus: '10,2' },
  { tag: 'flat-bedroom-a', place: FLAT, focus: '2.2,7.4' },
  { tag: 'flat-bedroom-b', place: FLAT, focus: '6,7.4' },
  { tag: 'mend-ward', place: MEND, focus: '12.6,8' },
  { tag: 'mend-front', place: MEND, focus: '4.5,4' },
] as const;

const HOURS = [
  { tag: 'day', hours: 14 },
  { tag: 'night', hours: 21 },
] as const;

for (const shot of SHOTS) {
  for (const time of HOURS) {
    test(`${shot.tag} at ${time.tag}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'phone-upright', 'Upright shows the rotate card.');
      test.setTimeout(90_000);
      await mkdir(OUT, { recursive: true });
      await page.goto(`/?room&place=${shot.place}&focus=${shot.focus}&hours=${String(time.hours)}`);
      await page.waitForSelector('[data-testid="house-scene"] canvas');
      await page.waitForTimeout(6000);
      await page.screenshot({
        path: `${OUT}/${shot.tag}-${time.tag}-${testInfo.project.name}.jpg`,
        type: 'jpeg',
        quality: 82,
      });
    });
  }
}
