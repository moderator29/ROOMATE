/**
 * The Tailway in the real game: walk out of the corner shop to Late Corner,
 * the Loop's kerb outside it, and read the stop's live departure panel, by
 * day and by night. The panel is the network's own board on the game's
 * clock (`apps/client/src/world/rail/KerbBoards.tsx`).
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { LOOP_ROUTE } from '../../packages/content/dist/index.js';
import { walkTo, where } from './helpers/walk';

const OUT = 'docs/screens/rail';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

const HOURS = [
  { name: 'day', hour: 11 },
  { name: 'night', hour: 21.5 },
] as const;

test('a Loop kerb shows its live departures in the street', async ({ page }, info) => {
  test.setTimeout(600_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  const kerb = LOOP_ROUTE.stops.find((stop) => stop.id === 'late-corner');
  expect(kerb).toBeDefined();
  if (kerb === undefined) return;

  for (const when of HOURS) {
    await page.goto(`/?at=corner-shop&debug=1&hour=${when.hour}#play`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
        timeout: 60_000,
      })
      .toBe('mainland/riverside/market-row');
    await page.waitForTimeout(1500);
    /* Stand on the pavement a few steps short of the stop, the panel in view. */
    await walkTo(page, { x: kerb.x + 1.8, z: kerb.z + 1.4 }, 1.0, 40);
    const reached = await where(page);
    expect(Math.hypot(reached.x - kerb.x, reached.z - kerb.z)).toBeLessThan(6);
    await page.waitForTimeout(4000);
    await page.screenshot({
      path: `${OUT}/street-kerb-${when.name}-${size}.jpg`,
      type: 'jpeg',
      quality: 78,
    });
  }
  expect(errors).toEqual([]);
});
