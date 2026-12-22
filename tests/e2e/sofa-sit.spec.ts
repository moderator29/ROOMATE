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
 * a sit lasts about two of those seconds, so a player saw whatever the
 * first two seconds happened to be doing: upright at one second, folded 40
 * degrees over at two. That is why one morning's screenshot could be
 * upright and that evening's prone with nothing between them but the
 * shutter. The rig now loops `REST.sitHold`, the span of that clip where he
 * is sitting up.
 *
 * So this sits him down and reads back the spine angle the renderer drew on
 * every frame he spent on the cushion — recorded in the page, frame by
 * frame, because a sit is over in about the time a round trip takes.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk.ts';
import { openVerbs } from './helpers/verbs.ts';

const OUT = 'docs/screens/sofa';

/** The sofa in flat 3B, and the floor in front of it he walks to. */
const SOFA = { x: 4.6, z: 2.4 };

/**
 * The most a sitting raccoon's spine may lean, in degrees off vertical.
 *
 * Measured off the rig: standing idle reads about 13 degrees, the span the
 * sit is held on runs between 3 and 23, and the deep fold that reads as
 * lying across the sofa is 30 to 44. Twenty-five is clear of the pose we
 * want and well under the one we do not.
 */
const UPRIGHT_DEG = 25;

/**
 * How long to watch him for, in milliseconds.
 *
 * Sitting is a beat, not a wait (`FEEL.md` §4): the whole thing lasts about
 * two seconds. Five covers the settle onto the cushion, the sit itself and
 * the rise off it, which is every frame a player ever sees him down there.
 */
const WATCH_MS = 5_000;
/**
 * Below this his origin is off the cushion: mid-settle, or back on his feet.
 *
 * The cushion is at 0.66 and his origin settles `REST.sitSink` below it,
 * which is 0.2 since the sink was measured off the rig on 8 December rather
 * than guessed. Halfway up from the floor is clear of the settle and well
 * under where he ends up.
 */
const ON_THE_CUSHION_Y = 0.4;

/** Which raccoon sits: the Boss, or any other through `SIT_CHARACTER` (a new model's proof). */
const SITTER = process.env['SIT_CHARACTER'] ?? 'boss';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: SITTER,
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

/**
 * Starts recording the body the renderer draws, one entry a frame.
 *
 * In the page rather than over the wire: a sit is two seconds long, and a
 * round trip for each reading would sample perhaps a dozen of the frames in
 * it and miss whatever happened between them.
 */
async function watchBody(page: Page): Promise<void> {
  await page.evaluate(() => {
    const seen: [number, number, string][] = [];
    (globalThis as unknown as Record<string, unknown>)['__sofaWatch'] = seen;
    const tick = (): void => {
      const stats = window.__roomatePerf as
        { bodyTiltDeg?: number; bodyY?: number; bodyPose?: string } | undefined;
      if (stats !== undefined) {
        seen.push([stats.bodyTiltDeg ?? -1, stats.bodyY ?? -1, stats.bodyPose ?? '']);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** Each frame recorded: spine angle in degrees, origin height, clip drawn. */
type Frame = [number, number, string];

async function watched(page: Page): Promise<Frame[]> {
  return page.evaluate(
    () => (globalThis as unknown as Record<string, unknown>)['__sofaWatch'] as Frame[],
  );
}

/** Taps Sit Down where he stands, through the sheet when it opens one. */
async function sitDown(page: Page): Promise<void> {
  const button = page.getByTestId('action-button');
  await expect(button).toBeVisible({ timeout: 30_000 });
  await openVerbs(page);
  const sheet = page.getByTestId('verb-sheet');
  const sit = sheet.getByRole('button', { name: /sit/i }).first();
  await sit.click();
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 30_000 });
}

test('he sits up on the sofa, and stays sitting up', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = info.project.name;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await openFlat(page);
  await walkTo(page, SOFA, 0.9, 60);

  await watchBody(page);
  await sitDown(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/sit-${SITTER === 'boss' ? '' : `${SITTER}-`}${size}.png` });
  await page.waitForTimeout(WATCH_MS);

  const frames = await watched(page);
  // The sit itself: on the cushion, and drawn in the sit. The last frames
  // of the walk in and the first of the stand up are neither.
  const onTheCushion = frames
    .filter(([, y, pose]) => y >= ON_THE_CUSHION_Y && pose === 'sit')
    .map(([tiltDeg]) => tiltDeg);

  expect(onTheCushion.length, 'he never spent a frame on the cushion').toBeGreaterThan(4);
  expect(Math.min(...onTheCushion), 'the read-out reports no spine angle').toBeGreaterThanOrEqual(
    0,
  );
  const most = Math.max(...onTheCushion);
  expect(
    most,
    `his spine reached ${most.toFixed(1)} degrees off vertical while he was on the ` +
      `cushion: that is folded over the sofa, not sitting on it`,
  ).toBeLessThan(UPRIGHT_DEG);

  expect(errors, errors.join('\n')).toEqual([]);
});
