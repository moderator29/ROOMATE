/**
 * Arriving, the view starts behind him, whoever was ready first.
 *
 * The way he faces used to be written by his own raccoon's first frame, and
 * the camera read it on its own: mounted first, or with his model still on
 * its way, it read nought, or the way he faced in the last place, and
 * arrived in front of him (Number 14, facing west, 22 December).
 * `playerlate` brings him in after the camera on purpose.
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

interface Seen {
  readonly frame: number;
  readonly looks: number;
  readonly here: boolean;
  readonly x: number;
}
interface Host {
  __seen: Seen[];
  __roomatePerf?: { frames: number; cameraYaw: number; bodyX: number; x: number };
}

/* The page's own modules, by the address the dev server gives them. */
const PLACE_STORE: string = '/src/world/place/placeStore.ts';
const CAMERA_VIEW: string = '/src/scene/cameraView.ts';

const off = (a: number, b: number): number => Math.abs(((((b - a + 180) % 360) + 360) % 360) - 180);

async function watch(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.addInitScript(() => {
    const host = window as unknown as Host;
    host.__seen = [];
    let last = -1;
    const look = (): void => {
      const perf = host.__roomatePerf;
      /* The rig has drawn once its distance is written. */
      if (perf !== undefined && perf.frames !== last && perf.frames > 1) {
        last = perf.frames;
        host.__seen.push({
          frame: perf.frames,
          looks: (((perf.cameraYaw + 180) % 360) + 360) % 360,
          here: perf.bodyX !== 0,
          x: perf.x,
        });
      }
      window.requestAnimationFrame(look);
    };
    window.requestAnimationFrame(look);
  });
}

/** A fifteenth of a second to every frame the page draws, however long the machine takes over it. */
async function framesKeepTime(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let now = performance.now();
    const tick = (): void => {
      now += 1000 / 15;
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
    performance.now = () => now;
  });
}

const seen = (page: Page): Promise<Seen[]> =>
  page.evaluate(() => (window as unknown as Host).__seen);

/** Puts him down in the running place, the way a door or the map does: a landing and an arrival. */
async function land(page: Page, x: number, z: number, degrees: number): Promise<void> {
  await page.evaluate(
    async ([atX, atZ, turn, store]) => {
      const { usePlace } = (await import(store)) as {
        usePlace: {
          getState: () => { arrivals: number };
          setState: (next: object) => void;
        };
      };
      usePlace.setState({
        landing: { x: atX, z: atZ, facing: (turn * Math.PI) / 180 },
        arrivals: usePlace.getState().arrivals + 1,
      });
    },
    [x, z, degrees, PLACE_STORE] as const,
  );
}

test('out of doors the view opens behind him with the camera mounted first', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'phone-upright',
    'One size is enough for an order of frames.',
  );
  test.setTimeout(600_000);
  await watch(page);
  await page.goto('/?debug=1&playerlate=4000&at=corner-shop&hour=12&spot=-21.3,18,270#play');
  await page.waitForFunction(
    () => (window as unknown as Host).__seen.filter((s) => s.here).length > 12,
    undefined,
    { timeout: 150_000, polling: 250 },
  );
  const all = await seen(page);
  const before = all.filter((s) => !s.here);
  console.log(
    `${String(before.length)} frames without him, looking ${[...new Set(before.map((s) => Math.round(s.looks)))].join(', ')}; now ${String(Math.round(all.at(-1)?.looks ?? -1))}`,
  );
  expect(before.length, 'the camera drew before he was there').toBeGreaterThan(0);
  for (const s of before) expect(off(s.looks, 270), `frame ${String(s.frame)}`).toBeLessThan(5);
  expect(off(all.at(-1)?.looks ?? 0, 270), 'and settles down the street, west').toBeLessThan(15);

  /* Put down again in the same street, facing the other way: nothing carries over. */
  const from = all.length;
  await land(page, 20, 18, 90);
  await page.waitForFunction(
    (count) => (window as unknown as Host).__seen.length > count + 14,
    from,
    { timeout: 300_000, polling: 250 },
  );
  /* From the frame after he is there: his place and his heading arrive together or not at all. */
  const later = (await seen(page)).slice(from);
  const after = later.slice(later.findIndex((s) => s.x > 0) + 1);
  expect(after.length).toBeGreaterThan(4);
  console.log(`put down facing east, looking ${after.map((s) => Math.round(s.looks)).join(', ')}`);
  for (const s of after) expect(off(s.looks, 90), `frame ${String(s.frame)}`).toBeLessThan(15);
});

test('and with his raccoon there first, the same', async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== 'phone-upright',
    'One size is enough for an order of frames.',
  );
  test.setTimeout(600_000);
  await watch(page);
  await page.goto('/?debug=1&at=corner-shop&hour=12&spot=-21.3,18,270#play');
  await page.waitForFunction(
    () => (window as unknown as Host).__seen.filter((s) => s.here).length > 12,
    undefined,
    { timeout: 150_000, polling: 250 },
  );
  const all = await seen(page);
  console.log(
    `${String(all.length)} frames, looking ${[...new Set(all.map((s) => Math.round(s.looks)))].join(', ')}`,
  );
  for (const s of all) expect(off(s.looks, 270), `frame ${String(s.frame)}`).toBeLessThan(15);
});

test('indoors the first look opens on his face with the camera mounted first', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'phone-upright',
    'One size is enough for an order of frames.',
  );
  test.setTimeout(600_000);
  await watch(page);
  /* From a street he left facing east, so an old heading is there to carry over. */
  await page.goto('/?debug=1&at=corner-shop&hour=12&spot=20,18,90#play');
  await page.waitForFunction(
    () => (window as unknown as Host).__seen.filter((s) => s.here).length > 4,
    undefined,
    { timeout: 150_000, polling: 250 },
  );
  const facing = await page.evaluate(
    async ([store, view]) => {
      const place = (await import(store)) as {
        usePlace: { getState: () => { arrivals: number }; setState: (next: object) => void };
      };
      const content = (await import(view)) as {
        playerFacing: { radians: number };
      };
      /* Home, facing north-west. What the camera is told is read as the place opens, before he is in it. */
      const turn = (315 * Math.PI) / 180;
      place.usePlace.setState({
        place: 'mainland/riverside/market-row/block-a/number-14/f3/flat-3b',
        landing: { x: 3.6, z: 2, facing: turn },
        arrivals: place.usePlace.getState().arrivals + 1,
      });
      for (let i = 0; i < 200; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        const scene = document
          .querySelector('[data-testid="play-screen"]')
          ?.getAttribute('data-place');
        if (scene?.endsWith('/flat-3b') === true) break;
      }
      return (content.playerFacing.radians * 180) / Math.PI;
    },
    [PLACE_STORE, CAMERA_VIEW] as const,
  );
  expect(off(facing, 315), 'told as the place opened').toBeLessThan(1);
});

test('turning the phone neither starts the arrival again nor throws the view back behind him', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-upright', 'It turns the one page both ways.');
  test.setTimeout(600_000);
  await framesKeepTime(page);
  await watch(page);
  /* Facing across the street and a little east: behind him looks at 30, along the street at 90. */
  await page.goto('/?debug=1&at=corner-shop&hour=12&spot=-21.3,18,30#play');
  const drawn = async (count: number): Promise<number> => {
    const from = (await seen(page)).length;
    await page.waitForFunction(
      (target) => (window as unknown as Host).__seen.length >= target,
      from + count,
      { timeout: 400_000, polling: 100 },
    );
    return from;
  };
  /*
   * While the view is on its way round: the turn goes on from where it is,
   * and never back. The page is on a clock of its own (`framesKeepTime`), or
   * a slow machine has the view home before the phone is turned and this
   * proves nothing.
   */
  await page.waitForFunction(
    () => {
      const last = (window as unknown as Host).__seen.at(-1);
      return last !== undefined && last.here && last.looks > 32;
    },
    undefined,
    { timeout: 150_000, polling: 30 },
  );
  const during = (await seen(page)).length - 1;
  const caught = (await seen(page)).at(-1)?.looks ?? 0;
  expect(caught, 'caught on the way').toBeLessThan(80);
  await page.setViewportSize({ width: 844, height: 390 });
  await drawn(12);
  const turning = (await seen(page)).slice(during);
  console.log(`turned on the way: ${turning.map((s) => Math.round(s.looks)).join(', ')}`);
  for (let i = 1; i < turning.length; i += 1)
    expect(turning[i]?.looks ?? 0).toBeGreaterThan((turning[i - 1]?.looks ?? 0) - 1);
  expect(off(turning.at(-1)?.looks ?? 0, 90)).toBeLessThan(15);
  /* And once it is there: upright and sideways again, it stays. */
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ] as const) {
    const at = (await seen(page)).at(-1)?.looks ?? 0;
    const from = (await seen(page)).length;
    await page.setViewportSize({ width, height });
    await drawn(4);
    for (const s of (await seen(page)).slice(from))
      expect(off(s.looks, at), `${String(width)}x${String(height)}`).toBeLessThan(2);
  }
});
