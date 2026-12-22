/**
 * The first look on arriving: the lens a quarter to his front, held for two
 * seconds the player can see, then eased round behind him; at once if he
 * walks (`scene/camera/arrival.ts`).
 *
 * It was first counted from the frame his body was live, and the two seconds
 * went by under the loading card: nobody saw it. So this reads, every frame
 * the browser draws, what covers the room and how much of the turn is left,
 * and the cover is held up longer than the hold by keeping one model file
 * back. With the clock counted from mount the first test fails: the look is
 * already leaving when the room is uncovered.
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

/** Longer than the hold (2000 ms) and the ease (1400 ms) together. */
const COVER_KEPT_MS = 5000;
/** Mirrored from `CAMERA_ARRIVAL`: this project does not resolve the workspace packages. */
const HOLD_MS = 2000;
const LONGEST_FRAME_MS = 100;

interface Sample {
  readonly at: number;
  readonly frame: number;
  readonly covered: boolean;
  readonly live: boolean;
  readonly look: number;
  readonly yaw: number;
  readonly x: number;
  readonly z: number;
}

async function arrive(page: Page, where = ''): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.addInitScript(() => {
    const host = window as unknown as {
      __look: unknown[];
      __roomatePerf?: {
        frames: number;
        arrivalLook: number;
        cameraYaw: number;
        bodyX: number;
        x: number;
        z: number;
      };
    };
    host.__look = [];
    let last = -1;
    const watch = (): void => {
      const perf = host.__roomatePerf;
      if (perf !== undefined && perf.frames !== last) {
        last = perf.frames;
        host.__look.push({
          at: performance.now(),
          frame: perf.frames,
          covered:
            document.querySelector('[data-testid="game-reveal"], [data-testid="flat-curtain"]') !==
            null,
          live: perf.bodyX !== 0,
          look: perf.arrivalLook,
          yaw: perf.cameraYaw,
          x: perf.x,
          z: perf.z,
        });
      }
      window.requestAnimationFrame(watch);
    };
    window.requestAnimationFrame(watch);
  });
  /* One roommate's file comes late, so the room stays covered well past the hold. */
  let first = true;
  await page.route(/\.glb(\?|$)/, async (route) => {
    if (first) {
      first = false;
      await new Promise((resolve) => setTimeout(resolve, COVER_KEPT_MS));
    }
    await route.continue();
  });
  await page.goto(`/?debug=1${where}#play`);
  await page.waitForFunction(
    () => {
      const seen = (window as unknown as { __look: { covered: boolean; live: boolean }[] }).__look;
      return seen.some((s) => s.covered) && seen.some((s) => s.live && !s.covered);
    },
    undefined,
    { timeout: 120_000, polling: 100 },
  );
}

const samples = (page: Page): Promise<Sample[]> =>
  page.evaluate(() => (window as unknown as { __look: Sample[] }).__look);

test('the first look waits for the room to be seen, holds, and eases away', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a clock.');
  test.setTimeout(400_000);
  /* In the shop, facing the way that asks for a turn: at home he starts facing the lens already. */
  await arrive(page, '&at=corner-shop&hour=12&spot=20,18,135');
  await page.waitForFunction(
    () => {
      const seen = (window as unknown as { __look: { covered: boolean; look: number }[] }).__look;
      const last = seen.at(-1);
      return last !== undefined && !last.covered && last.look === 0;
    },
    undefined,
    { timeout: 120_000, polling: 100 },
  );
  const all = await samples(page);
  const uncovered = all.findIndex((s, i) => !s.covered && all.slice(0, i).some((b) => b.covered));
  expect(uncovered).toBeGreaterThan(0);
  const seen = all.slice(uncovered);

  const under = all.slice(0, uncovered).filter((s) => s.live && s.look > 0);
  expect(under.length, 'he was live under the cover').toBeGreaterThan(1);
  for (const s of under) expect(s.look, `frame ${String(s.frame)}, still covered`).toBe(1);
  const coveredFor = (under.at(-1)?.at ?? 0) - (under[0]?.at ?? 0);
  expect(seen[0]?.look, 'the turn is whole when the room is uncovered').toBe(1);

  /* The hold, on the camera's own clock: each frame counts its length, a long one for no more than its cap. */
  let held = 0;
  let previous = seen[0]?.at ?? 0;
  for (const s of seen) {
    if (s.look < 1) break;
    held += Math.min(s.at - previous, LONGEST_FRAME_MS);
    previous = s.at;
  }
  expect(held, 'held where it can be seen').toBeGreaterThan(HOLD_MS * 0.8);

  /* Then it only ever eases down, and the lens really turned. */
  for (let i = 1; i < seen.length; i += 1)
    expect(seen[i]?.look ?? 0).toBeLessThanOrEqual((seen[i - 1]?.look ?? 0) + 1e-6);
  expect(Math.abs((seen.at(-1)?.yaw ?? 0) - (seen[0]?.yaw ?? 0))).toBeGreaterThan(5);
  console.log(
    `covered ${String(Math.round(coveredFor))} ms with him live, held ${String(Math.round(held))} ms seen, ${String(seen.length)} frames`,
  );
});

test('walking ends the first look at once', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'One size is enough for a clock.');
  test.setTimeout(170_000);
  await arrive(page);
  const from = (await samples(page)).length;
  await page.keyboard.down('KeyW');
  await page.waitForFunction(
    () => {
      const seen = (window as unknown as { __look: { look: number }[] }).__look;
      return (seen.at(-1)?.look ?? 1) < 1;
    },
    undefined,
    { timeout: 60_000, polling: 50 },
  );
  await page.keyboard.up('KeyW');
  /* From his first step, not from the key: a slow machine takes a while to hear the key. */
  const seen = (await samples(page)).slice(from - 1);
  const start = seen[0];
  const stepped = seen.findIndex(
    (s) => Math.hypot(s.x - (start?.x ?? 0), s.z - (start?.z ?? 0)) > 0.05,
  );
  const leaving = seen.findIndex((s) => s.look < 1);
  expect(stepped, 'he walked').toBeGreaterThan(0);
  expect(leaving, 'the look leaves within three frames of his first step').toBeLessThanOrEqual(
    stepped + 3,
  );
  /* And it was his step that ended it, not the clock running out. */
  let held = 0;
  for (let i = 1; i < leaving; i += 1)
    held += Math.min((seen[i]?.at ?? 0) - (seen[i - 1]?.at ?? 0), LONGEST_FRAME_MS);
  expect(held, 'the hold was cut short').toBeLessThan(HOLD_MS);
});

test('turning the phone does not start the first look again', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'It turns the one page both ways.');
  test.setTimeout(170_000);
  await arrive(page);
  const from = (await samples(page)).length - 1;
  /* In the middle of the hold. */
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () => (window as unknown as { __look: { look: number }[] }).__look.at(-1)?.look === 0,
    undefined,
    { timeout: 120_000, polling: 100 },
  );
  const seen = (await samples(page)).slice(from);
  let held = 0;
  for (let i = 1; i < seen.length; i += 1) {
    expect(seen[i]?.look ?? 0).toBeLessThanOrEqual((seen[i - 1]?.look ?? 0) + 1e-6);
    if ((seen[i]?.look ?? 0) >= 1)
      held += Math.min((seen[i]?.at ?? 0) - (seen[i - 1]?.at ?? 0), LONGEST_FRAME_MS);
  }
  expect(held, 'one hold, not two').toBeLessThan(HOLD_MS * 1.25);
  /* And after it is over. */
  const yaw = seen.at(-1)?.yaw ?? 0;
  const over = from + seen.length;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(
    (count) => (window as unknown as { __look: unknown[] }).__look.length > count + 10,
    over,
    { timeout: 60_000, polling: 100 },
  );
  for (const s of (await samples(page)).slice(over)) {
    expect(s.look).toBe(0);
    expect(Math.abs(s.yaw - yaw)).toBeLessThan(2);
  }
  console.log(`held ${String(Math.round(held))} ms across the turn`);
});
