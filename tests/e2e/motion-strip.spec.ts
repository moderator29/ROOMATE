/**
 * Motion, proved in frames: the founder's word for every raccoon on
 * 9 December was *stiff*, and a single still cannot argue with that.
 *
 * Six frames 150 ms apart of the player's raccoon walking among the crowd on
 * Market Row, then six of him standing, so the walk's arm swing and bounce
 * and the idle's breath and weight shift can be seen frame to frame. The
 * frames are cropped round the raccoon and kept side by side in
 * `docs/screens/motion/`. Phone landscape only: this is a strip, not a
 * layout, and the layout sizes are other specs' job.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/motion';
const FRAMES = 6;
const GAP_MS = 150;

/** Whose walk: the Boss, or a new model through `MOTION_CHARACTER`. */
const WALKER = process.env['MOTION_CHARACTER'] ?? 'boss';
const TAG = WALKER === 'boss' ? '' : `${WALKER}-`;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: WALKER,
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

async function strip(page: Page, name: string): Promise<readonly number[]> {
  const size = page.viewportSize() ?? { width: 844, height: 390 };
  /* The middle of the screen, where the camera holds the player. */
  const clip = {
    x: size.width * 0.3,
    y: size.height * 0.15,
    width: size.width * 0.4,
    height: size.height * 0.75,
  };
  /*
   * The page's clock is held still and stepped 150 ms at a time: this
   * machine renders in software and one screenshot takes seconds, so wall
   * time between shutters says nothing. Game time between frames is exact.
   */
  const start = await page.evaluate(() => performance.now());
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  const taken: number[] = [];
  for (let i = 0; i < FRAMES; i += 1) {
    if (i > 0) await page.clock.runFor(GAP_MS);
    taken.push(Math.round((await page.evaluate(() => performance.now())) - start));
    await page.screenshot({ path: `${OUT}/${name}-${i + 1}.png`, clip });
  }
  await page.clock.resume();
  return taken;
}

test('every raccoon moves: a walk and an idle, frame by frame', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a motion strip, shot once at the main size');
  test.setTimeout(300_000);
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install();
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );

  await page.goto('/?at=market-stalls&debug=1&hour=11#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(9000);

  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1200);
  const walk = await strip(page, `${TAG}walk`);
  await page.keyboard.up('ArrowLeft');

  await page.waitForTimeout(2500);
  const idle = await strip(page, `${TAG}idle`);

  info.annotations.push({ type: 'walk-ms', description: walk.join(',') });
  info.annotations.push({ type: 'idle-ms', description: idle.join(',') });
  expect(errors).toEqual([]);
});
