/**
 * The raccoon and the camera move only when the player moves them.
 *
 * The founder's report (22 December): "the character or camera moves by
 * itself". Each step here is one way that happened, driven the way a hand
 * drives it, and each reads the mover's own position and the camera's own
 * distance rather than a picture: a screenshot cannot tell a raccoon who
 * stopped from one who is still drifting.
 *
 * Phone upright only: the rule is the same code at every size, and the
 * narrow screen is where the stick's zone was smallest.
 */

import { test, expect, type CDPSession, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';
import { where, type Where } from './helpers/walk.ts';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: true,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

/** Under this, in metres, he has not moved: the glide after a release is 0.1 m. */
const STILL_M = 0.01;
/** Frames a drift is measured over: a walk covers 0.15 m a frame at the mover's longest step. */
const DRIFT_FRAMES = 6;

function gap(a: Where, b: Where): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** How far he travels over the next moment. */
async function drift(page: Page): Promise<number> {
  const from = await where(page);
  const start = await frames(page);
  await page.waitForFunction(
    (target) => (window.__roomatePerf as unknown as { frames: number }).frames >= target,
    start + DRIFT_FRAMES,
    { timeout: 60_000 },
  );
  return gap(from, await where(page));
}

/**
 * Let a release finish. Letting go is a short glide by design (a tenth of a
 * metre, `MOVEMENT.deceleration`), and the mover's step is capped, so at a
 * software renderer's pace the glide is a few frames, not a few milliseconds.
 */
async function settle(page: Page): Promise<void> {
  const start = await frames(page);
  await page.waitForFunction(
    (target) => (window.__roomatePerf as unknown as { frames: number }).frames >= target,
    start + 4,
    { timeout: 60_000 },
  );
}

/**
 * Let the game draw this many frames. Time in this spec is frames, never
 * milliseconds: on a loaded machine a software renderer may draw one frame
 * in the time a real phone draws sixty, and a push that was "held for 700
 * ms" was sometimes held for no frame at all.
 */
async function advance(page: Page, count: number): Promise<void> {
  const start = await frames(page);
  await page.waitForFunction(
    (target) => (window.__roomatePerf as unknown as { frames: number }).frames >= target,
    start + count,
    { timeout: 90_000 },
  );
}

/** Who the game says is moving him this frame (`input/drive.ts`). */
async function driver(page: Page): Promise<string> {
  return page.evaluate(() => (window.__roomatePerf as unknown as { driver: string }).driver);
}

/** Frames drawn so far: time in this spec is counted in these, not in milliseconds. */
async function frames(page: Page): Promise<number> {
  return page.evaluate(() => (window.__roomatePerf as unknown as { frames: number }).frames);
}

async function cameraDistance(page: Page): Promise<number> {
  return page.evaluate(
    () => (window.__roomatePerf as unknown as { cameraDistance: number }).cameraDistance,
  );
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

async function stickZone(page: Page): Promise<Box> {
  const box = await page.getByTestId('joystick').boundingBox();
  if (box === null) throw new Error('The stick has no zone on screen.');
  return box;
}

async function touch(
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  points: readonly { readonly id: number; readonly x: number; readonly y: number }[],
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map((p) => ({ id: p.id, x: p.x, y: p.y })),
  });
}

/** The flat, loaded, with the raccoon standing in it. */
async function openFlat(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* Behind the shut door there is nothing to steer: a press lands on the door. */
  await expect(page.getByTestId('scene-loading')).toHaveCount(0, { timeout: 120_000 });
  await page.waitForFunction(() => (window.__roomatePerf?.x ?? 0) !== 0, undefined, {
    timeout: 120_000,
  });
  /* The opening scene holds the controls until it is answered (`helpers/comedy.ts`). */
  await answerAnyBeat(page);
  await page.waitForTimeout(800);
  return errors;
}

test('the raccoon rests unless the player moves him', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(400_000);
  const errors = await openFlat(page);

  const zone = await stickZone(page);
  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;

  await test.step('1-2. left alone, he stays where he is', async () => {
    expect.soft(await drift(page), 'untouched').toBeLessThan(STILL_M);
    expect.soft(await driver(page), 'nobody is driving').toBe('nobody');
  });

  await test.step('3-4. a push walks him and letting go stops him', async () => {
    const from = await where(page);
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 30, { steps: 4 });
    await advance(page, 8);
    expect.soft(gap(from, await where(page)), 'walked while held').toBeGreaterThan(0.2);
    expect.soft(await driver(page), 'the player is driving').toBe('player');
    await page.mouse.up();
    await settle(page);
    expect.soft(await drift(page), 'after release').toBeLessThan(STILL_M);
    expect.soft(await driver(page), 'nobody is driving again').toBe('nobody');
  });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a resting thumb and an edge landing do not move him', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(400_000);
  const errors = await openFlat(page);

  const zone = await stickZone(page);
  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;

  await test.step('a thumb resting on the stick does not creep him along', async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 3, cy + 2);
    await advance(page, 4);
    expect.soft(await drift(page), 'three pixels of jitter').toBeLessThan(STILL_M);
    await page.mouse.up();
  });

  await test.step('a thumb landing at the edge of the zone does not send him running', async () => {
    const ex = zone.x + zone.width - 4;
    await page.mouse.move(ex, cy);
    await page.mouse.down();
    await page.mouse.move(ex - 2, cy + 1);
    await advance(page, 4);
    expect.soft(await drift(page), 'edge landing').toBeLessThan(STILL_M);
    await page.mouse.up();
    await advance(page, 8);
  });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the raccoon stops when the game is left', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(400_000);
  const errors = await openFlat(page);

  const zone = await stickZone(page);
  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;

  await test.step('9. the window losing focus with the stick held stops him', async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 20, cy - 24, { steps: 3 });
    await advance(page, 6);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await settle(page);
    expect.soft(await drift(page), 'after blur').toBeLessThan(STILL_M);
    await page.mouse.up();
    await advance(page, 4);
  });

  await test.step('9. the page being hidden with the stick held stops him', async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx - 20, cy + 24, { steps: 3 });
    await advance(page, 6);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await settle(page);
    expect.soft(await drift(page), 'after hide').toBeLessThan(STILL_M);
    await page.mouse.up();
    await advance(page, 4);
  });

  expect(errors, errors.join('\n')).toEqual([]);
});

/* On its own, so that each of the two fits one turn on the shared machine. */
test('the raccoon stops when a sheet opens over the game', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(400_000);
  const errors = await openFlat(page);

  const zone = await stickZone(page);
  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;

  await test.step('7. a sheet opening with the stick held stops him', async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 22, cy + 22, { steps: 3 });
    await advance(page, 6);
    const pressed = await page.evaluate(() => {
      const key = document.querySelector<HTMLElement>('[data-testid="pause-button"]');
      key?.click();
      return key !== null;
    });
    expect(pressed, 'the pause key is on screen').toBe(true);
    await expect(page.getByTestId('pause-sheet')).toBeVisible();
    await settle(page);
    expect.soft(await drift(page), 'under an open sheet').toBeLessThan(STILL_M);
    await page.mouse.up();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pause-sheet')).toBeHidden();
    expect.soft(await drift(page), 'after the sheet closes').toBeLessThan(STILL_M);
  });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the raccoon stops for a swallowed key and a turned phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(400_000);
  const errors = await openFlat(page);

  const zone = await stickZone(page);
  const cx = zone.x + zone.width / 2;
  const cy = zone.y + zone.height / 2;

  await test.step('a key whose release the browser swallowed does not walk him for ever', async () => {
    /* Holding the command key, the system eats the key-up of any other key. */
    await page.evaluate(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'KeyD', key: 'd', metaKey: true, bubbles: true }),
      );
      window.dispatchEvent(
        new KeyboardEvent('keyup', { code: 'MetaLeft', key: 'Meta', bubbles: true }),
      );
    });
    await advance(page, 4);
    expect.soft(await drift(page), 'after a command-key chord').toBeLessThan(STILL_M);
    /* Whatever happened, put the key back up for the steps after this one. */
    await page.keyboard.press('KeyD');
    await advance(page, 8);
  });

  await test.step('turning the phone with the stick held stops him', async () => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx - 24, cy - 20, { steps: 3 });
    await advance(page, 6);
    await page.setViewportSize({ width: 844, height: 390 });
    await settle(page);
    expect.soft(await drift(page), 'after a turn').toBeLessThan(STILL_M);
    await page.mouse.up();
    await page.setViewportSize({ width: 390, height: 844 });
    await advance(page, 8);
  });

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a thumb on the stick and a finger on the room is not a pinch', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a rule test.');
  test.setTimeout(600_000);
  const errors = await openFlat(page);

  await test.step('11. a thumb on the stick and a finger on the room is not a pinch', async () => {
    const cdp = await page.context().newCDPSession(page);
    const now = await stickZone(page);
    const sx = now.x + now.width / 2;
    const sy = now.y + now.height / 2;
    const before = await cameraDistance(page);
    const stick = { id: 1, x: sx, y: sy };
    await touch(cdp, 'touchStart', [stick]);
    /*
     * The second finger lands on the room and drags away from the thumb:
     * read as a pinch, that is a spread, which zooms in from the resting stop.
     */
    for (let step = 0; step <= 6; step += 1) {
      const finger = { id: 2, x: 150 + step * 34, y: 420 - step * 40 };
      await touch(cdp, step === 0 ? 'touchStart' : 'touchMove', [stick, finger]);
      await advance(page, 1);
    }
    await touch(cdp, 'touchEnd', []);
    await advance(page, 14);
    const after = await cameraDistance(page);
    expect
      .soft(Math.abs(after - before) / before, 'zoom changed by a stick thumb and an orbit finger')
      .toBeLessThan(0.02);
    expect.soft(await drift(page), 'after two touches').toBeLessThan(STILL_M);
  });

  expect(errors, errors.join('\n')).toEqual([]);
});
