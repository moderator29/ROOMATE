/**
 * The HUD at night, beside the same HUD by day, at the four playing sizes.
 *
 * The flat's day is seeded from its save (`roomate.flat.v1`), so one shot
 * is at two in the afternoon and one at half past ten at night, with the
 * same player and the same room. Everything the HUD draws is glass over the
 * world, so night is where a plate that leans on the room's light would
 * vanish; the pair goes to `docs/screens/hud/night/` to be read side by side.
 */

import { test, expect } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

function flatAt(minuteOfDay: number): string {
  return JSON.stringify({
    clock: { day: 3, minuteOfDay },
    household: {
      balance: 30_000,
      cleanliness: 70,
      rentPaidThroughDay: 6,
      choresDone: 2,
      lateFeesMinor: 0,
    },
    needs: { hunger: 60, energy: 50, hygiene: 70, social: 50, sanity: 65 },
  });
}

const HOURS = [
  { name: 'day', minuteOfDay: 14 * 60 },
  { name: 'night', minuteOfDay: 22 * 60 + 30 },
] as const;

for (const hour of HOURS) {
  test(`the flat HUD by ${hour.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.height > view.width, 'Upright gets the rotate card.');
    const size = `${String(view.width)}x${String(view.height)}`;
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
       window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(flatAt(hour.minuteOfDay))});`,
    );
    await page.goto('/#play');
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(4000);
    await page.screenshot({
      path: `docs/screens/hud/night/${hour.name}-${size}.jpg`,
      quality: 80,
      timeout: 60_000,
    });
  });
}
