/**
 * Sitting on the sofa, proved as a pose and not as a picture.
 *
 * `laneP-rest.spec.ts` already proves *where* the raccoon ends up — on the
 * cushion, at the anchor's height, rather than on the carpet in front of
 * it. This proves what shape he is in once he is there, which a screenshot
 * cannot: from the flat's camera, which looks down over the back of the
 * sofa, a raccoon sitting up and a raccoon folded flat across the cushions
 * are the same brown shape, and the founder saw the second one under a card
 * that said "Sit Down".
 *
 * The cause was the clip. The generated `sit` is ten and a half seconds of
 * the whole action — lower, fold forward, shift about, stand back up — and
 * played end to end it spends most of its length with the body pitched 30
 * to 40 degrees over. Which of those a player saw depended on when they
 * looked, which is why one morning's screenshot could be upright and that
 * evening's prone with nothing between them but the shutter. The rig now
 * loops `REST.sitHold`, the span of that clip where he is sitting up.
 *
 * So this samples the spine angle the renderer actually drew, over longer
 * than the whole clip lasts, and insists every sample reads as sitting up.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk.ts';

const OUT = 'docs/screens/sofa';

/** The sofa in flat 3B, and the floor in front of it he walks to. */
const SOFA = { x: 4.6, z: 2.4 };

/**
 * The most a sitting raccoon's spine may lean, in degrees off vertical.
 *
 * Measured off the rig: standing idle reads about 13 degrees, the span the
 * sit is held on runs between 7 and 20, and the deep fold that reads as
 * lying across the sofa is 30 to 40. Twenty-five is clear of the pose we
 * want and well under the one we do not.
 */
const UPRIGHT_DEG = 25;

/** Longer than the 10.67 s `sit` clip, so no phase of it can hide. */
const SAMPLES = 24;
const SAMPLE_MS = 500;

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

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  // The dev server re-optimises its dependencies on a cold start and reloads
  // the page under the test; let that happen before anything reads back.
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible();
}

/** How far off vertical the renderer drew the player's spine this frame. */
async function tilt(page: Page): Promise<number> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as { bodyTiltDeg?: number } | undefined;
    return stats?.bodyTiltDeg ?? -1;
  });
}

/** Walks him to the sofa and taps Sit Down, through the sheet if offered. */
async function sitDown(page: Page): Promise<void> {
  await walkTo(page, SOFA, 0.9, 60);
  const button = page.getByTestId('action-button');
  await expect(button).toBeVisible({ timeout: 30_000 });
  await button.click();
  const sheet = page.getByTestId('verb-sheet');
  const sit = sheet.getByRole('button', { name: /sit/i }).first();
  if (await sit.isVisible().catch(() => false)) await sit.click();
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 30_000 });
  // The settle onto the cushion is 0.6 s of eased movement, not a jump.
  await page.waitForTimeout(1200);
}

test('he sits up on the sofa, and stays sitting up', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = `${info.project.name}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await openFlat(page);
  await sitDown(page);
  await page.screenshot({ path: `${OUT}/sit-${size}.png` });

  const worst: number[] = [];
  for (let i = 0; i < SAMPLES; i += 1) {
    const at = await tilt(page);
    expect(at, 'the debug read-out is not reporting a spine angle').toBeGreaterThanOrEqual(0);
    worst.push(at);
    await page.waitForTimeout(SAMPLE_MS);
  }

  const most = Math.max(...worst);
  console.log(size, 'tilts', worst.map((v) => v.toFixed(1)).join(' '));
  expect(
    most,
    `his spine reached ${most.toFixed(1)}° off vertical while the card said Sit Down: ` +
      `that is folded over the sofa, not sitting on it`,
  ).toBeLessThan(UPRIGHT_DEG);

  expect(errors, errors.join('\n')).toEqual([]);
});
