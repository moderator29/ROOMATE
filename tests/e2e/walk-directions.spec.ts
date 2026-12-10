/**
 * Walking every way the stick points, out of doors.
 *
 * Out of doors the camera takes the open quarter of the street, and it
 * turns while the raccoon walks. Until 9 December the stick was read
 * against a camera that never turned, then against one that did, every
 * frame: held straight down the screen, he spun on the spot. This walks
 * the eight directions a thumb can push, each followed by its opposite so
 * he ends up roughly where he began, and checks for each one that he
 * covers ground, goes the way the screen said when he set off, and stops
 * turning once he is going.
 *
 * It also keeps a six-frame strip of the walk toward the camera, 150 ms
 * apart, in `docs/screens/motion/walk-down-*.png`.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { cameraYaw, screenToWorld, where } from './helpers/walk.ts';

const OUT = 'docs/screens/motion';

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

/** Screen directions, each followed by its opposite. */
const PUSHES: readonly { readonly name: string; readonly keys: readonly string[] }[] = [
  { name: 'down', keys: ['ArrowDown'] },
  { name: 'up', keys: ['ArrowUp'] },
  { name: 'left', keys: ['ArrowLeft'] },
  { name: 'right', keys: ['ArrowRight'] },
  { name: 'down-left', keys: ['ArrowDown', 'ArrowLeft'] },
  { name: 'up-right', keys: ['ArrowUp', 'ArrowRight'] },
  { name: 'down-right', keys: ['ArrowDown', 'ArrowRight'] },
  { name: 'up-left', keys: ['ArrowUp', 'ArrowLeft'] },
];

const HOLD_MS = 2500;
/**
 * Well under a walk held 2.5 s. At three frames a second in software the
 * sim step is capped, so he covers about half a metre a wall-clock second,
 * and a stall or a passer-by can stop him short. Spinning on the spot is
 * what this catches, and that covers next to nothing.
 */
const AT_LEAST_M = 0.5;
/** How much he may still be turning over the last half second, in radians. */
const SETTLED_RAD = 0.2;

function screenVector(keys: readonly string[]): { x: number; z: number } {
  let x = 0;
  let z = 0;
  for (const key of keys) {
    if (key === 'ArrowLeft') x -= 1;
    if (key === 'ArrowRight') x += 1;
    if (key === 'ArrowUp') z -= 1;
    if (key === 'ArrowDown') z += 1;
  }
  const length = Math.hypot(x, z);
  return { x: x / length, z: z / length };
}

function facing(page: Page): Promise<number> {
  return page.evaluate(() => {
    const stats = (window as Window & { __roomatePerf?: { facing: number } }).__roomatePerf;
    return stats?.facing ?? 0;
  });
}

function turned(a: number, b: number): number {
  return Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
}

async function openStreet(page: Page, at: string): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto(`/?at=${at}&debug=1&hour=11#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(6000);
}

/*
 * The market, where the spin was found: buildings close on one side turn
 * the camera off the house bearing. And the square, where it is open.
 */
for (const place of ['market-stalls', 'square'] as const) {
  test(`he walks every way the stick points, and stops turning (${place})`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'phone', 'a movement check, run once at the main size');
    test.setTimeout(300_000);
    await openStreet(page, place);

    for (const push of PUSHES) {
      const start = await where(page);
      const yaw = await cameraYaw(page);
      const screen = screenVector(push.keys);
      const wanted = screenToWorld(screen.x, screen.z, yaw);

      for (const key of push.keys) await page.keyboard.down(key);
      await page.waitForTimeout(HOLD_MS - 500);
      const late = await facing(page);
      await page.waitForTimeout(500);
      const end = await facing(page);
      const at = await where(page);
      for (const key of push.keys) await page.keyboard.up(key);
      await page.waitForTimeout(500);

      const dx = at.x - start.x;
      const dz = at.z - start.z;
      const moved = Math.hypot(dx, dz);
      expect(moved, `${push.name}: moved ${moved.toFixed(2)} m`).toBeGreaterThan(AT_LEAST_M);
      const along = (dx * wanted.x + dz * wanted.z) / moved;
      expect(along, `${push.name}: went the way the screen said`).toBeGreaterThan(0.8);
      expect(turned(late, end), `${push.name}: still turning`).toBeLessThan(SETTLED_RAD);
    }
  });
}

test('the walk toward the camera, frame by frame', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a motion strip, shot once at the main size');
  test.setTimeout(300_000);
  await mkdir(OUT, { recursive: true });
  await page.clock.install();
  await openStreet(page, 'market-stalls');

  const size = page.viewportSize() ?? { width: 844, height: 390 };
  const clip = {
    x: size.width * 0.3,
    y: size.height * 0.15,
    width: size.width * 0.4,
    height: size.height * 0.75,
  };
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(1200);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const facings: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    if (i > 0) await page.clock.runFor(150);
    facings.push(await facing(page));
    await page.screenshot({ path: `${OUT}/walk-down-${String(i + 1)}.png`, clip });
  }
  await page.clock.resume();
  await page.keyboard.up('ArrowDown');
  const first = facings[0] ?? 0;
  for (const later of facings) expect(turned(first, later)).toBeLessThan(SETTLED_RAD);
});
