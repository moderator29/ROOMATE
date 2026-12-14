/**
 * The street camera (BUILD-FLOW ruling 3, IDEAS R-26), as a player meets it.
 *
 * Walks out of Number 14 the way a player does, then films a short walk
 * down Market Row: the low camera behind him, a wider lens, the raccoon at
 * about a fifth of the screen with the street and the buildings above. The
 * frames go to `docs/screens/street-camera/` to be looked at beside
 * `docs/refs/benchmark/2026-12-14-high-gen/ref-board-street-level.jpg`.
 *
 * No frame rate anywhere: this machine renders in software.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk';
import { takeWay } from './helpers/go';

const OUT = 'docs/screens/street-camera';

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

/** Copied, not imported: a spec does not resolve the workspace packages. */
const PLACE = {
  thirdFloor: 'mainland/riverside/market-row/block-a/number-14/f3',
  groundFloor: 'mainland/riverside/market-row/block-a/number-14/f0',
  street: 'mainland/riverside/market-row',
} as const;

const WHERE = {
  stairThird: { x: 5.1, z: 3.3 },
  streetDoor: { x: 13.4, z: 1.2 },
} as const;

/** `CAMERA_STREET` in `packages/content/src/palette.ts`. */
const STREET = { distance: 8 } as const;

async function placeOf(page: Page): Promise<string | null> {
  return page.getAttribute('[data-testid=play-screen]', 'data-place');
}

async function take(page: Page, portalId: string, arrives: string): Promise<void> {
  await takeWay(page, portalId, 30_000);
  await expect.poll(async () => placeOf(page), { timeout: 30_000 }).toBe(arrives);
  await page.waitForTimeout(1200);
}

async function cameraOf(page: Page): Promise<{ distance: number; yaw: number }> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return { distance: stats?.['cameraDistance'] ?? 0, yaw: stats?.['cameraYaw'] ?? 0 };
  });
}

test.describe('the street camera', () => {
  test.use({ deviceScaleFactor: 1 });

  test('low behind him, a fifth of the screen, the street ahead', async ({ page }) => {
    test.setTimeout(600_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    await mkdir(OUT, { recursive: true });

    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
    );
    await page.goto('/?debug=1#play');
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForTimeout(2500);
    await take(page, 'flat-out', PLACE.thirdFloor);
    await walkTo(page, WHERE.stairThird, 0.8, 90);
    await take(page, 'third-stair-down', PLACE.groundFloor);
    await walkTo(page, WHERE.streetDoor, 0.8, 90);
    await take(page, 'ground-street', PLACE.street);
    await page.waitForTimeout(3000);

    const resting = await cameraOf(page);
    expect(resting.distance).toBeGreaterThan(STREET.distance * 0.6);
    expect(resting.distance).toBeLessThanOrEqual(STREET.distance + 0.01);
    await page.screenshot({ path: `${OUT}/rest-${size}.png` });

    /* A short walk along the pavement, then a turn: frames every 400 ms. */
    await page.keyboard.down('d');
    await page.waitForTimeout(500);
    await page.keyboard.up('d');
    await page.keyboard.down('w');
    for (let frame = 0; frame < 6; frame += 1) {
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/walk-${frame}-${size}.png` });
    }
    await page.keyboard.up('w');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/after-walk-${size}.png` });
    const after = await cameraOf(page);
    await writeFile(`${OUT}/camera-${size}.json`, JSON.stringify({ resting, after }, null, 2));
  });
});
