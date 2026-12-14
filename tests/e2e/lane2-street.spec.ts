/**
 * Outside the flat door, at the five sizes, against the built client.
 *
 * The founder's `docs/refs/founder/02-street-cars-wrong.png` and
 * `03-street-empty.png` are of Market Row with slab cars on it and nothing
 * happening; `04-camera-too-far.png` is a city of roofs with no raccoon in
 * it. This walks a raccoon out of Number 14 the way a player does — no
 * teleport, no dev query — and saves what he would see, with the renderer's
 * own draw-call and triangle count beside it.
 *
 * No frame rate is reported anywhere in here. This machine renders in
 * software and has no GPU, so a frame rate measured on it would be a lie.
 * Draw calls and triangles are what a device is actually asked for, and
 * they are what the street's budget is written in, per graphics tier.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk';
import { takeWay } from './helpers/go';
import { SCENE_BUDGETS } from '../../packages/content/dist/index.js';

const OUT = 'docs/screens/lane2';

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

/**
 * Copied rather than imported: a Playwright spec is compiled on its own and
 * does not resolve the workspace packages. The building's own unit tests
 * fail first if any of this moves.
 */
const PLACE = {
  thirdFloor: 'mainland/riverside/market-row/block-a/number-14/f3',
  groundFloor: 'mainland/riverside/market-row/block-a/number-14/f0',
  street: 'mainland/riverside/market-row',
} as const;

const WHERE = {
  stairThird: { x: 5.1, z: 3.3 },
  streetDoor: { x: 13.4, z: 1.2 },
} as const;

interface Cost {
  readonly tier: 'low' | 'mid' | 'high';
  readonly drawCalls: number;
  readonly triangles: number;
  readonly cameraDistance: number;
}

async function costOf(page: Page): Promise<Cost> {
  return page.evaluate(() => {
    /* `walk.ts` declares this window field with the two fields it reads;
       the renderer's record has more on it, and this is the narrowing. */
    const stats = window.__roomatePerf as unknown as Record<string, number | string> | undefined;
    const count = (key: string): number => {
      const value = stats?.[key];
      return typeof value === 'number' ? value : 0;
    };
    const tier = stats?.['tier'];
    return {
      tier: tier === 'mid' || tier === 'high' ? tier : 'low',
      drawCalls: count('drawCalls'),
      triangles: count('triangles'),
      cameraDistance: count('cameraDistance'),
    };
  });
}

async function placeOf(page: Page): Promise<string | null> {
  return page.getAttribute('[data-testid=play-screen]', 'data-place');
}

async function take(page: Page, portalId: string, arrives: string): Promise<void> {
  await takeWay(page, portalId, 30_000);
  await expect.poll(async () => placeOf(page), { timeout: 30_000 }).toBe(arrives);
  await page.waitForTimeout(1200);
}

/** Flat, landing, stair, hall, street: the whole way out, on the keys. */
async function toTheStreet(page: Page): Promise<void> {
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
  await page.waitForTimeout(2500);
}

test.describe('Market Row, as a player reaches it', () => {
  /* One pixel per pixel: these walk eighty metres on a software renderer. */
  test.use({ deviceScaleFactor: 1 });

  test('the street, the traffic and the camera, at five sizes', async ({ page }, testInfo) => {
    test.setTimeout(600_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await mkdir(OUT, { recursive: true });
    await toTheStreet(page);

    /* The street as he stands on it, with the traffic running. */
    await page.screenshot({ path: `${OUT}/street-${size}.jpg` });
    const resting = await costOf(page);

    /*
     * Pinched all the way out: the gesture that produced `04-camera-too-far`.
     * The wheel is the desktop half of the same ladder, and it is what a
     * headless browser can drive.
     */
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      for (let turn = 0; turn < 24; turn += 1) {
        await page.mouse.wheel(0, 240);
        await page.waitForTimeout(90);
      }
    }
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/street-pulled-out-${size}.jpg` });
    const pulled = await costOf(page);

    await writeFile(
      `${OUT}/cost-${size}.json`,
      `${JSON.stringify({ size, resting, pulled }, null, 2)}\n`,
    );

    /* The budget is the claim, so it is asserted rather than admired. */
    expect(resting.drawCalls, `draw calls on ${size}`).toBeLessThanOrEqual(
      SCENE_BUDGETS[resting.tier].outdoor.drawCalls,
    );
    /* The clamp: however hard the player pulls, the camera stops. */
    expect(pulled.cameraDistance).toBeLessThan(140);
    expect(errors).toEqual([]);
    testInfo.annotations.push({
      type: 'cost',
      description: `${size}: ${String(resting.drawCalls)} draw calls, ${String(
        resting.triangles,
      )} triangles`,
    });
  });
});
