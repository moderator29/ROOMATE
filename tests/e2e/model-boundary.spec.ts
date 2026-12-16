/**
 * One missing model never takes the scene down.
 *
 * Every model waits on its own file behind a `ModelBoundary`. Before it, a
 * failed GLB fetch threw past a bare `<Suspense fallback={null}>` and React
 * unmounted the whole canvas: one chair that would not download and the flat
 * went dark. This blocks one model's file in the flat and one on the street,
 * and checks that the place still draws and nothing reached the page as an
 * uncaught error.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { where } from './helpers/walk';

const OUT = 'docs/screens/model-boundary';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

/**
 * Refuses the first model file under `folder` that the scene asks for, and
 * every later request for that same file. Returns the blocked path, once
 * there is one.
 */
async function blockOne(page: Page, folder: string): Promise<() => string | null> {
  let blocked: string | null = null;
  await page.route('**/*.glb', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (blocked === null && path.includes(folder)) blocked = path;
    if (path === blocked) await route.abort('failed');
    else await route.continue();
  });
  return () => blocked;
}

/** The scene is still on screen and still drawing. */
async function stillDrawing(page: Page): Promise<void> {
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByTestId('play-screen')).toBeVisible();
  const box = await page.locator('canvas').first().boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(200);
}

async function shoot(page: Page, name: string): Promise<void> {
  const view = page.viewportSize();
  const tag = view === null ? 'unknown' : `${String(view.width)}x${String(view.height)}`;
  await mkdir(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/${name}-${tag}.jpg`, type: 'jpeg', quality: 72 });
}

test.describe('a model that will not load', () => {
  test.setTimeout(600_000);

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
       window.localStorage.setItem('roomate.front.intro.v1', 'seen');`,
    );
  });

  test('leaves the flat standing without it', async ({ page }) => {
    const uncaught: string[] = [];
    page.on('pageerror', (error) => uncaught.push(error.message));
    const blocked = await blockOne(page, '/assets/gallery/');

    await page.goto('/?debug=1#play');
    await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 240_000 });
    await expect.poll(blocked, { timeout: 240_000 }).not.toBeNull();
    await page.waitForTimeout(6_000);

    await stillDrawing(page);

    /* And the player can still move: a missing chair is not a frozen flat. */
    /* Tried each way in turn: a wall on one side is not a frozen flat. */
    let moved = 0;
    for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) {
      const before = await where(page);
      await page.keyboard.down(key);
      await page.waitForTimeout(1_200);
      await page.keyboard.up(key);
      await page.waitForTimeout(300);
      const after = await where(page);
      moved = Math.max(moved, Math.hypot(after.x - before.x, after.z - before.z));
      if (moved > 0.2) break;
    }
    expect(moved, 'the raccoon still walks').toBeGreaterThan(0.2);

    await shoot(page, 'flat');
    expect(uncaught).toEqual([]);
  });

  test('leaves the street standing without it', async ({ page }) => {
    const uncaught: string[] = [];
    page.on('pageerror', (error) => uncaught.push(error.message));
    const blocked = await blockOne(page, '/assets/city/');

    await page.goto('/?at=corner-shop#play');
    await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 240_000 });
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
        timeout: 240_000,
      })
      .toBe('mainland/riverside/market-row');
    await expect.poll(blocked, { timeout: 240_000 }).not.toBeNull();
    await page.waitForTimeout(6_000);

    await stillDrawing(page);
    await shoot(page, 'street');
    expect(uncaught).toEqual([]);
  });
});
