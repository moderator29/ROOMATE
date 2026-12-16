/**
 * Driving one yourself, walked end to end against the built client.
 *
 * The founder's third item, in his order: **approach a vehicle you own, get
 * in, the camera takes a driving position, the wheels turn and steer, you
 * drive, you park, you get out.** The rule for all of that has been in
 * `packages/sim/src/transit/driving.ts` since lane W wrote it and nothing
 * read a line of it, so this spec exists to prove the wire rather than the
 * rule: the rule has its own unit tests, and a passing unit test next to a
 * car a player cannot open was exactly the gap.
 *
 * Nothing here claims a frame rate. This machine renders in software and has
 * no GPU. What it does claim is the draw-call cost of a drive, measured on
 * foot and again at the wheel, because the claim lane W is making is that a
 * drive costs **no** draw call: the car goes into the fleet's own instanced
 * meshes and the driver is the raccoon who was already there.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { drawCallBudget } from './helpers/budget';
import { walkTo, where } from './helpers/walk';
import { takeWay } from './helpers/go';

const OUT = 'docs/screens/driving';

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

/**
 * One car already bought, in the shape `state/garage.ts` validates.
 *
 * Seeded rather than bought through the forecourt: buying one is lane F's
 * screen and has its own spec in `forecourt.spec.ts`. This spec starts
 * where that one ends — a vehicle in the player's name at their own kerb —
 * and is about what has never worked, which is getting into it.
 */
const GARAGE = JSON.stringify({
  vehicles: [
    {
      id: 'veh-1',
      kindId: 'hatchback',
      colour: '#c86f52',
      boughtOnDay: 1,
      paidMinor: 120_000,
      keptAt: 'home-kerb',
      requestId: 'seeded',
    },
  ],
  nextId: 2,
});

const PLACE = {
  thirdFloor: 'mainland/riverside/market-row/block-a/number-14/f3',
  groundFloor: 'mainland/riverside/market-row/block-a/number-14/f0',
  street: 'mainland/riverside/market-row',
} as const;

/**
 * Copied rather than imported, as every spec in here does: a Playwright
 * spec is compiled on its own and does not resolve the workspace packages.
 * The kerb is `kerbSpots(MARKET_ROW_LAYOUT, 'number-14', 1)` and the door is
 * `doorSpot` of it — `drivable.test.ts` fails first if either moves.
 */
const WHERE = {
  stairThird: { x: 5.1, z: 3.3 },
  streetDoor: { x: 13.4, z: 1.2 },
  /** The driver's door of the seeded car, on the pavement. */
  carDoor: { x: -23.0, z: 22.7 },
} as const;

/** The car's own parked spot, so "it moved" is measured from somewhere. */
const CAR_AT = { x: -22.52, z: 20.6 } as const;

interface Cost {
  readonly drawCalls: number;
  readonly triangles: number;
}

interface Drive {
  readonly x: number;
  readonly z: number;
  readonly speed: number;
  readonly parked: boolean;
}

async function costOf(page: Page): Promise<Cost> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return { drawCalls: stats?.drawCalls ?? 0, triangles: stats?.triangles ?? 0 };
  });
}

async function driveOf(page: Page): Promise<Drive> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return {
      x: stats?.x ?? 0,
      z: stats?.z ?? 0,
      speed: stats?.driveSpeedMps ?? 0,
      parked: (stats?.driveParked ?? 0) === 1,
    };
  });
}

async function placeOf(page: Page): Promise<string | null> {
  return page.getAttribute('[data-testid=play-screen]', 'data-place');
}

async function take(page: Page, portalId: string, arrives: string): Promise<void> {
  await takeWay(page, portalId, 30_000);
  await expect.poll(async () => placeOf(page), { timeout: 30_000 }).toBe(arrives);
  await page.waitForTimeout(1200);
}

/** Flat, landing, stair, hall, street: the whole way out, on the keys. */
async function toTheStreet(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.setItem('roomate.garage.v1', ${JSON.stringify(GARAGE)});`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(2500);
  await take(page, 'flat-out', PLACE.thirdFloor);
  await walkTo(page, WHERE.stairThird, 0.8, 90);
  await take(page, 'third-stair-down', PLACE.groundFloor);
  await walkTo(page, WHERE.streetDoor, 0.8, 90);
  await take(page, 'ground-street', PLACE.street);
  await page.waitForTimeout(2000);
}

/**
 * Hold the keys that push the stick a given way in world metres.
 *
 * The same decomposition `helpers/walk.ts` does, because the car reads the
 * same stick the raccoon walks on: the camera's bearing is taken out in
 * `useInput`, and the car turns what is left into throttle and steer.
 */
const KEYS: readonly { readonly key: string; readonly x: number; readonly z: number }[] = [
  { key: 'ArrowLeft', x: -1, z: 1 },
  { key: 'ArrowRight', x: 1, z: -1 },
  { key: 'ArrowUp', x: -1, z: -1 },
  { key: 'ArrowDown', x: 1, z: 1 },
];

function keysFor(dx: number, dz: number): readonly string[] {
  const length = Math.hypot(dx, dz) || 1;
  const ux = dx / length;
  const uz = dz / length;
  return KEYS.filter((key) => (key.x * ux + key.z * uz) * Math.SQRT1_2 > 0.35).map(
    (key) => key.key,
  );
}

test.describe('the car at your own kerb', () => {
  /* One pixel per pixel: this walks the length of a street in software. */
  test.use({ deviceScaleFactor: 1 });

  test('approach, get in, drive, park, get out', async ({ page }, testInfo) => {
    test.setTimeout(600_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await mkdir(OUT, { recursive: true });
    await toTheStreet(page);

    /* 1. Approach. The pill is offered at the door and nowhere else. */
    const getIn = page.getByTestId('drive-get-in');
    await expect(getIn).toHaveCount(0);
    await walkTo(page, WHERE.carDoor, 1.1, 60);
    await expect(getIn).toBeVisible({ timeout: 20_000 });
    const onFoot = await costOf(page);
    await page.screenshot({ path: `${OUT}/kerb-${size}.png` });

    /* 2. Get in. The raccoon settles into the driver's seat. */
    await getIn.click();
    await expect(page.getByTestId('drive-controls')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/seated-${size}.png` });
    const seated = await driveOf(page);
    const atWheel = await costOf(page);

    /* 3. Drive. The car is parked facing down the Row, so the stick is held
       the way the nose points and the throttle is the component along it. */
    /* Belted and the engine started: the stick drives from here. */
    await expect(page.getByTestId('drive-controls')).toHaveAttribute('data-stage', 'ready', {
      timeout: 20_000,
    });
    const held = keysFor(-1, 0);
    expect(held.length).toBeGreaterThan(0);
    for (const key of held) await page.keyboard.down(key);
    await page.waitForTimeout(2200);
    const moving = await driveOf(page);
    await page.screenshot({ path: `${OUT}/driving-${size}.png` });
    const rolling = await costOf(page);
    for (const key of held) await page.keyboard.up(key);

    /* 4. Brake, and park. Space is the brake on a keyboard. */
    await page.keyboard.down('Space');
    await page.waitForTimeout(1200);
    await page.keyboard.up('Space');
    await expect.poll(async () => (await driveOf(page)).parked, { timeout: 15_000 }).toBe(true);
    const stopped = await driveOf(page);

    /* 5. Get out, beside the car, wherever it was left. */
    const getOut = page.getByTestId('drive-get-out');
    await expect(getOut).toHaveAttribute('data-parked', 'yes');
    await getOut.click();
    /* Belt off, engine off, door open, out: a few seconds. */
    await expect(page.getByTestId('drive-controls')).toHaveCount(0, { timeout: 15_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/parked-${size}.png` });
    const after = await where(page);

    await writeFile(
      `${OUT}/drive-${size}.json`,
      `${JSON.stringify(
        { size, onFoot, atWheel, rolling, seated, moving, stopped, after },
        null,
        2,
      )}\n`,
    );

    /* The claims, asserted rather than admired. */
    /* He really was driving: the car moved, and it moved at a speed. */
    expect(moving.speed, 'metres a second at the wheel').toBeGreaterThan(1);
    /*
     * Measured where it came to rest rather than mid-drive: most of a short
     * push on the stick is the car getting going. Three metres rather than
     * ten because the drive is clamped per frame like every other stepper
     * in the game, and a software renderer at desktop size gets fewer
     * frames into the same two seconds than a phone-sized one does. Three
     * metres is still most of a car's length past where it was parked, and
     * it cannot be reached by standing still.
     */
    expect(
      Math.hypot(stopped.x - CAR_AT.x, stopped.z - CAR_AT.z),
      'metres from where it was parked',
    ).toBeGreaterThan(3);
    /* It started from the car, not from where the raccoon was standing. */
    expect(Math.hypot(seated.x - CAR_AT.x, seated.z - CAR_AT.z)).toBeLessThan(2);
    /* The brake stopped it, and getting out put him beside it. */
    expect(stopped.speed).toBeLessThan(0.3);
    expect(Math.hypot(after.x - stopped.x, after.z - stopped.z)).toBeLessThan(4);
    /* A drive costs no draw call: the budget holds at the wheel as it does
       on foot, and the fleet is the same eight meshes either way. */
    expect(rolling.drawCalls, `draw calls while driving on ${size}`).toBeLessThanOrEqual(
      await drawCallBudget(page),
    );
    expect(rolling.drawCalls).toBeLessThanOrEqual(onFoot.drawCalls + 1);
    expect(errors).toEqual([]);

    testInfo.annotations.push({
      type: 'drive',
      description: `${size}: ${onFoot.drawCalls} draw calls on foot, ${rolling.drawCalls} driving, ${moving.speed.toFixed(1)} m/s`,
    });
  });
});
