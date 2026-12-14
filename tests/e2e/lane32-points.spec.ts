/**
 * A seat nobody placed by hand (W-07).
 *
 * The toilet in Flat 3B has no hand-written anchor. Its kind says where its
 * seat is, so "Bathroom" now sits him on it instead of standing him beside
 * it holding a sitting pose in the air. Read off the drawn body, the way
 * `laneW-sitting.spec.ts` reads the chair and the sofa.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk.ts';

const OUT = 'docs/screens/lane32-recs/w07-points';

/** Where the kind table puts the seat of the flat's toilet, and its height. */
const SEAT = { x: 11.5, z: 8.55, surfaceY: 0.42 };
/** The floor beside it that the flat's author chose to stand on. */
const STAND = { x: 10.5, z: 8.5 };
const SINK_M = 0.2;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

interface Body {
  readonly bodyPose?: string;
  readonly bodyY?: number;
  readonly bodyX?: number;
  readonly bodyZ?: number;
}

async function body(page: Page): Promise<Body> {
  return page.evaluate(() => (window.__roomatePerf ?? {}) as Body);
}

test('he sits on the toilet, where its kind says the seat is', async ({ page }, info) => {
  test.setTimeout(900_000);
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible();

  await walkTo(page, STAND, 0.8, 120);
  const button = page.getByTestId('action-button');
  await expect(button).toBeVisible({ timeout: 30_000 });
  await button.click();
  const sheet = page.getByTestId('verb-sheet');
  const use = sheet.getByRole('button', { name: /bathroom/i }).first();
  if (await use.isVisible().catch(() => false)) await use.click();
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 30_000 });

  await expect
    .poll(async () => (await body(page)).bodyPose, { timeout: 20_000 })
    .toBe('sit');
  await page.waitForTimeout(1500);
  const down = await body(page);
  await page.screenshot({ path: `${OUT}/toilet-seat-${info.project.name}.png` });

  const away = Math.hypot((down.bodyX ?? 0) - SEAT.x, (down.bodyZ ?? 0) - SEAT.z);
  expect(away, `he settled ${away.toFixed(2)} m from the seat`).toBeLessThan(0.12);
  expect(down.bodyY ?? -1).toBeGreaterThan(SEAT.surfaceY - SINK_M - 0.03);
  expect(down.bodyY ?? -1).toBeLessThan(SEAT.surfaceY - SINK_M + 0.03);
  expect(errors, errors.join('\n')).toEqual([]);
});
