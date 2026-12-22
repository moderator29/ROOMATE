/**
 * How he is framed at rest in the running flat: a fifth of the screen's
 * height as he is really drawn, whole, his feet above the controls, and
 * nothing standing between the lens and him.
 *
 * The size is his posed outline through the real camera
 * (`__roomateDrawnBox`), not the box he is meant to fill. The spots are ones
 * the old camera failed: it let him stop 0.34 m off its aim, so he read up
 * to 3 points over; a tube cut a hole through the kitchen counter in front
 * of him instead of clearing it; and the picture behind the hall's lens was
 * never cleared at all.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  settings: { muted: true, quality: 'low', reducedMotion: false, haptics: false },
  welcome: { done: [], skipped: true },
  coached: true,
};

/** `CAMERA_SUBJECT.presets.roomInView`, in percent, and how far off he may read. */
const REST = 20;
const OFF_BY = 1;

interface Hooks {
  readonly __roomatePerf: {
    readonly frames: number;
    readonly worldStage: string;
    readonly dressingDue: number;
    readonly dressingIn: number;
    readonly raccoonsArriving: number;
    readonly x: number;
  };
  readonly __roomateHold: (on: boolean) => void;
  readonly __roomatePlace: (x: number, z: number, facing: number) => void;
  readonly __roomateDrawnBox: () => {
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null;
  readonly __roomateBlocked: () => number;
}

async function frames(page: Page, count: number): Promise<void> {
  const from = await page.evaluate(() => (window as unknown as Hooks).__roomatePerf.frames);
  await page.waitForFunction(
    (target) => (window as unknown as Hooks).__roomatePerf.frames >= target,
    from + count,
    { timeout: 90_000 },
  );
}

async function openDressed(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/?debug=1&arrive=0#play');
  await page.waitForFunction(
    () => {
      const perf = (window as unknown as Partial<Hooks>).__roomatePerf;
      return (
        perf !== undefined &&
        perf.x !== 0 &&
        perf.raccoonsArriving === 0 &&
        perf.worldStage === 'ready' &&
        perf.dressingDue > 0 &&
        perf.dressingIn >= perf.dressingDue
      );
    },
    undefined,
    { timeout: 150_000 },
  );
}

/** Stand him there, let the game settle, then hold the moment while the camera comes to rest. */
async function standAt(page: Page, x: number, z: number): Promise<void> {
  await page.evaluate(
    ([px, pz]) => {
      const host = window as unknown as Hooks;
      host.__roomateHold(false);
      host.__roomatePlace(px, pz, Math.PI / 4);
    },
    [x, z] as const,
  );
  await frames(page, 6);
  await page.evaluate(() => {
    (window as unknown as Hooks).__roomateHold(true);
  });
  await frames(page, 14);
}

async function readFraming(page: Page) {
  return page.evaluate(() => {
    const host = window as unknown as Hooks;
    const box = host.__roomateDrawnBox();
    if (box === null) throw new Error('He is not drawn.');
    const tops = ['hud-actions', 'joystick-pad', 'go-key']
      .map((id) => document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect().top)
      .filter((top): top is number => top !== undefined && top > window.innerHeight / 2);
    return {
      share: ((box.bottom - box.top) / window.innerHeight) * 100,
      whole:
        box.left >= 0 &&
        box.top >= 0 &&
        box.right <= window.innerWidth &&
        box.bottom <= window.innerHeight,
      feet: box.bottom,
      controls: tops.length === 0 ? window.innerHeight : Math.min(...tops),
      blocked: host.__roomateBlocked(),
    };
  });
}

test('he is a fifth of an upright phone, whole, with nothing in front of him', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'The sizes are taken in one page below.');
  test.setTimeout(172_000);
  await openDressed(page);
  for (const [spot, x, z] of [
    ['hall, behind the living room picture', 1.3, 2.6],
    ['living room, a step from the last spot', 3.6, 2],
    ['kitchen, behind the counter', 10.2, 2.2],
  ] as const) {
    await standAt(page, x, z);
    const seen = await readFraming(page);
    console.log(spot, JSON.stringify(seen));
    expect
      .soft(Math.abs(seen.share - REST), `${spot}: ${seen.share.toFixed(1)}%`)
      .toBeLessThan(OFF_BY);
    expect.soft(seen.whole, `${spot}: whole`).toBe(true);
    expect.soft(seen.feet, `${spot}: feet above the controls`).toBeLessThan(seen.controls);
    expect.soft(seen.blocked, `${spot}: of feet, chest and head, hidden`).toBe(0);
  }
});

test('his size holds at every playing size', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One page is turned through the sizes.');
  test.setTimeout(172_000);
  await openDressed(page);
  for (const [width, height] of [
    [360, 740],
    [844, 390],
    [820, 1180],
    [1180, 820],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await standAt(page, 3.6, 2);
    const seen = await readFraming(page);
    const size = `${String(width)}x${String(height)}`;
    console.log(size, JSON.stringify(seen));
    expect
      .soft(Math.abs(seen.share - REST), `${size}: ${seen.share.toFixed(1)}%`)
      .toBeLessThan(OFF_BY);
    expect.soft(seen.whole, `${size}: whole`).toBe(true);
    expect.soft(seen.blocked, `${size}: hidden`).toBe(0);
  }
});
