/**
 * The founder's step 5: one car, one superbike and one scooter, in the
 * running game, from purchase to riding to parking.
 *
 * `docs/refs/chat-prompts/2026-12-14-vehicle-collection-and-directives.md`
 * §8: "Integrate and test one car, one superbike and one scooter in actual
 * gameplay … Do not claim a vehicle is integrated until it has been tested
 * in the running game." So each of the three is bought on the forecourt
 * through the real wallet, found at the kerb outside Number 14 drawn as its
 * collection model, got onto, ridden, braked, parked and got off, and every
 * step is photographed into `docs/screens/lane30-vehicles/`.
 *
 * The models drawn are Lane 30's stand-ins until three sourced meshes are
 * approved (`docs/design/VEHICLE-CONTRACT-LANE30.md` §9a); what this proves
 * is the seam they will be swapped into. No frame rate is claimed: this
 * machine renders in software. Draw calls and triangles are written to a
 * JSON file beside the frames for Lane 23.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo, where } from './helpers/walk';

const OUT = 'docs/screens/lane30-vehicles';

/**
 * Copied rather than imported, as every spec in here does. Prices and sizes
 * are `packages/content/src/transit/vehicles.ts`; `collection.test.ts`
 * holds each model to the price of the kind it plays as.
 */
const PROOF = [
  { model: 'halcyra-solace', kind: 'sedan', priceMinor: 1_800_000, length: 4.5, width: 1.78 },
  { model: 'sabrecut-rapier', kind: 'motorcycle', priceMinor: 450_000, length: 2.15, width: 0.66 },
  { model: 'nippa-biscuit', kind: 'scooter', priceMinor: 120_000, length: 1.8, width: 0.58 },
] as const;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 2_500_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

const STREET = 'mainland/riverside/market-row';
/** The first kerb spot, `kerbSpots(MARKET_ROW_LAYOUT, 'number-14', 1)`. */
const KERB = { x: -22.52, z: 20.6 } as const;
/** `DRIVING.doorAlongFrac` and `doorAcrossM`. */
const DOOR = { alongFrac: 0.1, acrossM: 1.15 } as const;

interface Stats {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly x: number;
  readonly z: number;
  readonly speed: number;
  readonly parked: boolean;
}

async function statsOf(page: Page): Promise<Stats> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return {
      drawCalls: stats?.drawCalls ?? 0,
      triangles: stats?.triangles ?? 0,
      x: stats?.x ?? 0,
      z: stats?.z ?? 0,
      speed: stats?.driveSpeedMps ?? 0,
      parked: (stats?.driveParked ?? 0) === 1,
    };
  });
}

async function purse(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    if (raw === null) return 0;
    return (JSON.parse(raw) as { coinsMinor?: number }).coinsMinor ?? 0;
  });
}

const KEYS: readonly { readonly key: string; readonly x: number; readonly z: number }[] = [
  { key: 'ArrowLeft', x: -1, z: 1 },
  { key: 'ArrowRight', x: 1, z: -1 },
  { key: 'ArrowUp', x: -1, z: -1 },
  { key: 'ArrowDown', x: 1, z: 1 },
];

function keysFor(dx: number, dz: number): readonly string[] {
  const length = Math.hypot(dx, dz) || 1;
  return KEYS.filter(
    (key) => ((key.x * dx) / length + (key.z * dz) / length) * Math.SQRT1_2 > 0.35,
  ).map((key) => key.key);
}

test.skip(({ viewport }) => (viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');

/* One pixel per pixel, as `driving.spec.ts` does: this drives a street in
   software, and at tablet size a doubled frame leaves too few frames a
   second for a ride to cover any ground. */
test.use({ deviceScaleFactor: 1 });

for (const proof of PROOF) {
  test(`${proof.model}: bought, found at the kerb, ridden, parked`, async ({ page }) => {
    test.setTimeout(900_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(viewport.width)}x${String(viewport.height)}`;
    const shot = (step: string): string => `${OUT}/game-${proof.model}-${step}-${size}.jpg`;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      /* The lane's own port serves the client alone, so the game is played
         offline and the refused connection to the room server is expected. */
      if (message.type() === 'error' && !message.text().includes('ERR_CONNECTION_REFUSED')) {
        errors.push(message.text());
      }
    });
    await mkdir(OUT, { recursive: true });

    /* The save is seeded once for the tab, so the purchase below is still
       there when the game is opened after it. */
    await page.addInitScript(
      `if (window.sessionStorage.getItem('lane30') === null) {
         window.sessionStorage.setItem('lane30', '1');
         window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
       }`,
    );

    /* 1. Purchase, on the forecourt, through the real wallet. */
    await page.goto('/#forecourt');
    await expect(page.getByTestId('forecourt-screen')).toBeVisible({ timeout: 60_000 });
    const before = await purse(page);
    await page.getByTestId(`look-${proof.kind}`).click();
    await expect(page.getByTestId('yard-sheet')).toBeVisible();
    await page.getByTestId('yard-buy').click();
    await expect(page.getByTestId('yard-confirm')).toBeVisible();
    await page.getByTestId('yard-confirm-yes').click();
    await expect(page.getByTestId('yard-receipt')).toBeVisible();
    await page.screenshot({ path: shot('1-bought'), type: 'jpeg', quality: 84 });
    await page.getByTestId('yard-done').click();
    await expect(page.getByTestId(`owned-${proof.kind}`)).toBeVisible();
    expect(before - (await purse(page)), 'what the wallet lost').toBe(proof.priceMinor);

    /*
     * 2. Onto the Row. The game is opened standing on the pavement outside
     * Number 14, with the dev-only `?at=` instrument every street spec uses.
     * The stairs down from the flat are `driving.spec.ts`'s to prove; this
     * spec is about the vehicle.
     */
    await page.goto('/?at=home-kerb&debug=1&hour=13#play');
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
        timeout: 60_000,
      })
      .toBe(STREET);
    await page.waitForTimeout(2500);

    /* 3. It is at the kerb. Walk to its door. */
    const door = {
      x: KERB.x - proof.length * DOOR.alongFrac,
      z: KERB.z + proof.width / 2 + DOOR.acrossM,
    };
    const getIn = page.getByTestId('drive-get-in');
    await walkTo(page, door, 0.9, 140);
    await expect(getIn).toBeVisible({ timeout: 20_000 });
    const onFoot = await statsOf(page);
    await page.screenshot({ path: shot('2-kerb'), type: 'jpeg', quality: 84 });

    /* 4. On. */
    await getIn.click();
    await expect(page.getByTestId('drive-controls')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(1500);
    const seated = await statsOf(page);
    await page.screenshot({ path: shot('3-seated'), type: 'jpeg', quality: 84 });

    /* 5. Ride: the stick held the way the nose points. */
    /* Belted and the engine started: the stick drives from here. */
    await expect(page.getByTestId('drive-controls')).toHaveAttribute('data-stage', 'ready', {
      timeout: 20_000,
    });
    const held = keysFor(-1, 0);
    for (const key of held) await page.keyboard.down(key);
    await page.waitForTimeout(2200);
    const moving = await statsOf(page);
    await page.screenshot({ path: shot('4-riding'), type: 'jpeg', quality: 84 });
    for (const key of held) await page.keyboard.up(key);

    /* 6. Brake and park. */
    await page.keyboard.down('Space');
    await page.waitForTimeout(1200);
    await page.keyboard.up('Space');
    await expect.poll(async () => (await statsOf(page)).parked, { timeout: 15_000 }).toBe(true);
    const stopped = await statsOf(page);

    /* 7. Off, beside it, where it was left. */
    const getOut = page.getByTestId('drive-get-out');
    await expect(getOut).toHaveAttribute('data-parked', 'yes');
    await getOut.click();
    /* Belt off, engine off, door open, out: a few seconds. */
    await expect(page.getByTestId('drive-controls')).toHaveCount(0, { timeout: 15_000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: shot('5-parked'), type: 'jpeg', quality: 84 });
    const after = await where(page);

    await writeFile(
      `${OUT}/game-${proof.model}-${size}.json`,
      `${JSON.stringify({ model: proof.model, size, onFoot, seated, moving, stopped, after }, null, 2)}\n`,
    );

    expect(moving.speed, 'metres a second while riding').toBeGreaterThan(1);
    expect(
      Math.hypot(stopped.x - KERB.x, stopped.z - KERB.z),
      'metres from where it was parked',
    ).toBeGreaterThan(3);
    expect(Math.hypot(seated.x - KERB.x, seated.z - KERB.z)).toBeLessThan(2);
    expect(stopped.speed).toBeLessThan(0.3);
    expect(Math.hypot(after.x - stopped.x, after.z - stopped.z)).toBeLessThan(4);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
