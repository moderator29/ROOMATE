/**
 * How the raccoon feels to be: CLAUDE.md §13, filmed.
 *
 * A still frame cannot show movement, so everything here is a *sequence*.
 * Three of them, each a thing a player feels every few seconds:
 *
 *   turn-*   he is walking one way and the stick is pushed the other
 *   stop-*   the stick is let go and he comes to a halt
 *   camera-* the camera is pulled out and comes back
 *
 * Alongside the frames it reads the renderer's own numbers off `?debug=1`:
 * which clip is playing and where his feet actually are. That is the part a
 * screenshot cannot lie about — under software rendering two frames of the
 * same room differ by the renderer as much as by the game.
 *
 * **What this spec cannot tell you.** There is no GPU here and the flat
 * renders at about one frame a second. Every ease in the client is written as
 * `1 - exp(-delta / time constant)`, so at one frame a second each of them
 * completes inside a single frame: the camera arrives, the lean settles and
 * the raccoon stops between one screenshot and the next. So this asserts
 * *what* happened — the clip changed, the ground was covered, the camera
 * went out and came back — and never *how smoothly*. Smoothness is a claim
 * only a real phone can settle, and it is not made here.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { where } from './helpers/walk.ts';

const SHOTS = 'docs/screens/feel';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

/** The clip the local raccoon is being drawn in. */
async function pose(page: Page): Promise<string> {
  return page.evaluate<string>('window.__roomatePerf?.bodyPose ?? ""');
}

/** How far off vertical his spine is: non-zero once the real rig is up. */
async function tilt(page: Page): Promise<number> {
  return page.evaluate<number>('window.__roomatePerf?.bodyTiltDeg ?? 0');
}

async function cameraDistance(page: Page): Promise<number> {
  return page.evaluate<number>('window.__roomatePerf?.cameraDistance ?? 0');
}

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${PROFILE})`);
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 30_000 });
  /*
   * Wait for the raccoon himself, not for a timeout. Until the model is in,
   * the rig draws the capsule stand-in, which has no skeleton and so reports
   * no pose at all — a spec that starts before it is up reads the initial
   * `idle` and calls the walk broken. A third of a minute is generous: this
   * renderer manages about one frame a second.
   */
  await expect
    .poll(async () => tilt(page), { timeout: 40_000, intervals: [1000] })
    .toBeGreaterThan(0);
}

interface Frame {
  readonly pose: string;
  readonly x: number;
  readonly z: number;
  readonly distance: number;
}

/** Shoot `count` frames `gap` ms apart, recording the numbers with each. */
async function film(
  page: Page,
  name: string,
  size: string,
  count: number,
  gap: number,
): Promise<Frame[]> {
  const frames: Frame[] = [];
  for (let i = 0; i < count; i += 1) {
    const at = await where(page);
    frames.push({
      pose: await pose(page),
      x: Number(at.x.toFixed(3)),
      z: Number(at.z.toFixed(3)),
      distance: Number((await cameraDistance(page)).toFixed(2)),
    });
    await page.screenshot({ path: `${SHOTS}/${name}-${i + 1}-${size}.png` });
    await page.waitForTimeout(gap);
  }
  return frames;
}

/** How far apart two recorded frames are, in metres. */
function travelled(a: Frame, b: Frame): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

test.describe('game feel', () => {
  test.beforeAll(async () => {
    await mkdir(SHOTS, { recursive: true });
  });

  test('a turn, a stop and a camera move, frame by frame', async ({ page }, info) => {
    /* Thirteen screenshots at twice the pixel ratio on a software renderer:
       the frames themselves are most of the clock, not the game. */
    test.setTimeout(300_000);
    const viewport = info.project.use.viewport!;
    const size = `${viewport.width}x${viewport.height}`;
    await openFlat(page);

    // --- The turn. Walking one way, then asked to go the other. ---
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(1500);
    expect(await pose(page), 'holding the stick has to put him in a walk').not.toBe('idle');
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('ArrowDown');
    const turn = await film(page, 'turn', size, 4, 700);
    await page.keyboard.up('ArrowDown');
    // He keeps covering ground through the turn: a raccoon who stopped to
    // rotate on the spot and set off again is the skating fault §13 names.
    expect(
      travelled(turn[0]!, turn[turn.length - 1]!),
      `turn frames: ${JSON.stringify(turn)}`,
    ).toBeGreaterThan(0.05);
    expect(turn.every((frame) => frame.pose !== 'idle'), `turn frames: ${JSON.stringify(turn)}`).toBe(
      true,
    );

    // --- The stop. The stick is let go while he is at walking pace. ---
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(1500);
    await page.keyboard.up('ArrowUp');
    const stop = await film(page, 'stop', size, 4, 700);
    // Short: he glides a little and is standing by the last frame. How long
    // the glide takes cannot be read at one frame a second; how far it goes
    // can, and the sim's own tests pin the curve either side of it.
    expect(
      travelled(stop[0]!, stop[stop.length - 1]!),
      `stop frames: ${JSON.stringify(stop)}`,
    ).toBeLessThan(0.6);
    expect(await pose(page), 'he has to be standing a moment after letting go').toBe('idle');

    /*
     * The camera. Out a level, and back in again.
     *
     * Through the keyboard step the zoom gesture also listens for, rather
     * than the wheel: the wheel is on the canvas and the HUD sits over it,
     * so a wheel aimed at the middle of a phone-landscape screen never
     * reaches the rig. A player pinches there instead, which `camera.spec`
     * already films; what is wanted here is a camera move of a known size.
     */
    const near = await cameraDistance(page);
    await page.keyboard.press('-');
    const out = await film(page, 'camera-out', size, 3, 700);
    expect(
      out[out.length - 1]!.distance,
      `camera out: ${JSON.stringify(out)}`,
    ).toBeGreaterThan(near);
    await page.keyboard.press('+');
    const back = await film(page, 'camera-in', size, 3, 700);
    expect(
      back[back.length - 1]!.distance,
      `camera in: ${JSON.stringify(back)}`,
    ).toBeLessThan(out[out.length - 1]!.distance);

    // Printed so the numbers behind the frames are in the run's own log.
    console.log(
      `${size} feel: turn ${JSON.stringify(turn)} stop ${JSON.stringify(stop)} ` +
        `camera out ${JSON.stringify(out)} in ${JSON.stringify(back)}`,
    );
  });
});
