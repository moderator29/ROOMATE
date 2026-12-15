/**
 * No raccoon is ever a capsule, and the room never fades up round a raccoon
 * who is not there yet (FL-01, 15 December).
 *
 * The capsule fallback is gone (`tools/guards/noCapsule.test.ts` keeps it
 * gone); a raccoon still loading is only a soft shadow on the floor, which
 * `?debug=1` counts as `raccoonsArriving`. The flat's curtain waits for the
 * player's own model, so the moment it lifts he is standing there, and from
 * then on the count only falls.
 */

import { test, expect } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'nightowl',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const SIZES = [
  { width: 844, height: 390 },
  { width: 780, height: 360 },
  { width: 1180, height: 820 },
  { width: 1440, height: 900 },
] as const;

for (const size of SIZES) {
  test(`the flat lifts its curtain on a raccoon, not a capsule, at ${size.width}x${size.height}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(size);
    await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${PROFILE})`);
    await page.goto('/?debug=1#play');
    await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('flat-curtain')).toHaveCount(0, { timeout: 60_000 });
    // Ten seconds after the curtain, every raccoon in the flat is a raccoon.
    await expect
      .poll(() => page.evaluate<number>('window.__roomatePerf?.raccoonsArriving ?? -1'), {
        timeout: 10_000,
      })
      .toBe(0);
  });
}
