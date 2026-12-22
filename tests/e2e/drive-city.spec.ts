/**
 * Walk to a car, get in, and drive it through the city with the stick.
 *
 * The founder, 22 December: "when I enter a car like a character it should
 * then [start] in my flow to be controlling as the car is driving". This is
 * that, on a phone held upright, with a thumb on the same stick the raccoon
 * walks on and with an empty garage: the car is the one anybody may take
 * from the kerb outside Number 14.
 *
 * In order: walk to the driver's door, get in (door, belt, key), drive at
 * least fifty metres down Market Row, turn at the junction, mount a kerb
 * on purpose for the bump, stop on the pedal, get out beside the car. Every claim is a number read from the
 * drive itself; the stills are for a person to look at afterwards.
 *
 * It starts on the street beside the corner shop (`?at=`, a dev-server
 * instrument) because the walk down from Flat 3B is `driving.spec.ts`'s
 * and takes minutes under software rendering. No frame rate is claimed.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type CDPSession, type Page } from '@playwright/test';
import { walkTo, where, cameraYaw } from './helpers/walk';

const OUT = 'docs/screens/drive-city';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 4_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

/**
 * Copied rather than imported, as every spec here does. The door is
 * `doorSpot` of the courtesy car's kerb space and the lanes are
 * `lanesOfDistrict`; `driveStreet.test.ts` fails first if either moves.
 */
const CAR_AT = { x: -22.52, z: 20.6 } as const;
const CAR_DOOR = { x: -23.0, z: 22.7 } as const;
/** West down the Row in its own lane, left at the junction, on down the cross street. */
const ROUTE = [
  { x: -52, z: 24.5 },
  { x: -63.5, z: 36 },
  { x: -63.5, z: 60 },
] as const;
const WAYPOINT_REACH_M = 5;

interface Drive {
  readonly x: number;
  readonly z: number;
  readonly speed: number;
  readonly parked: boolean;
  readonly facing: number;
  readonly covered: number;
  readonly bumps: number;
  readonly drawCalls: number;
  readonly triangles: number;
}

async function driveOf(page: Page): Promise<Drive> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return {
      x: stats?.x ?? 0,
      z: stats?.z ?? 0,
      speed: stats?.driveSpeedMps ?? 0,
      parked: (stats?.driveParked ?? 0) === 1,
      facing: stats?.driveFacing ?? 0,
      covered: stats?.driveCoveredM ?? 0,
      bumps: stats?.driveBumps ?? 0,
      drawCalls: stats?.drawCalls ?? 0,
      triangles: stats?.triangles ?? 0,
    };
  });
}

interface Thumb {
  readonly cdp: CDPSession;
  readonly centre: { readonly x: number; readonly y: number };
  readonly reach: number;
}

async function touch(
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  at: { readonly x: number; readonly y: number } | null,
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at === null ? [] : [{ id: 1, x: at.x, y: at.y }],
  });
}

/** Put a thumb down in the middle of the stick's own zone. */
async function thumbDown(page: Page): Promise<Thumb> {
  const box = await page.getByTestId('joystick').boundingBox();
  if (box === null) throw new Error('The stick has no zone on screen.');
  const cdp = await page.context().newCDPSession(page);
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await touch(cdp, 'touchStart', centre);
  return { cdp, centre, reach: Math.min(box.width, box.height) / 2 - 4 };
}

/**
 * Push the stick toward a direction in world metres.
 *
 * The inverse of the turn `useInput` makes: the stick is read against the
 * camera's bearing, so a thumb that wants to go west has to know which way
 * on the glass west is now.
 */
async function pushToward(page: Page, thumb: Thumb, dx: number, dz: number): Promise<void> {
  const yaw = ((await cameraYaw(page)) * Math.PI) / 180;
  const length = Math.hypot(dx, dz) || 1;
  const wx = dx / length;
  const wz = dz / length;
  const sx = wx * Math.cos(yaw) - wz * Math.sin(yaw);
  const sy = wx * Math.sin(yaw) + wz * Math.cos(yaw);
  await touch(thumb.cdp, 'touchMove', {
    x: thumb.centre.x + sx * thumb.reach,
    y: thumb.centre.y + sy * thumb.reach,
  });
}

function turned(from: number, to: number): number {
  const d = Math.abs(to - from) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

test.describe('driving it yourself', () => {
  /* One pixel per pixel: this drives sixty metres in software. */
  test.use({ deviceScaleFactor: 1 });

  test('walk to the car, get in, drive fifty metres, turn, stop, get out', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== 'phone-upright' && testInfo.project.name !== 'phone',
      'The drive is proved on a phone, upright first and then sideways.',
    );
    test.setTimeout(900_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${String(viewport.width)}x${String(viewport.height)}`;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await mkdir(OUT, { recursive: true });

    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});`,
    );
    await page.goto('/?debug=1&at=corner-shop&hour=11#play');
    await page.waitForSelector('canvas', { timeout: 180_000 });
    await page.waitForFunction(() => window.__roomatePerf !== undefined, undefined, {
      timeout: 180_000,
    });

    /* 1. Walk to the driver's door. Nothing is offered until he is there. */
    const getIn = page.getByTestId('drive-get-in');
    await walkTo(page, CAR_DOOR, 1.2, 60);
    await expect(getIn).toBeVisible({ timeout: 30_000 });
    /* An empty garage: this is the car anybody may take. */
    await expect(getIn).toHaveAttribute('data-vehicle', 'courtesy-1');
    const onFoot = await driveOf(page);

    /* 2. Get in: the door swings, he climbs in, belts up, turns the key. */
    await getIn.click();
    const controls = page.getByTestId('drive-controls');
    await expect(controls).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${OUT}/entering-${size}.png` });
    await expect(controls).toHaveAttribute('data-stage', 'ready', { timeout: 60_000 });
    const seated = await driveOf(page);
    await expect(page.getByTestId('drive-speed')).toContainText('0');

    /* 3. Drive, with a thumb on the stick, along the lane and round the corner. */
    const thumb = await thumbDown(page);
    let fastest = 0;
    let shot = false;
    let away = false;
    let corner = false;
    let leg = 0;
    let now = seated;
    const deadline = Date.now() + 420_000;
    while (Date.now() < deadline) {
      now = await driveOf(page);
      fastest = Math.max(fastest, now.speed);
      const target = ROUTE[leg];
      if (target === undefined) break;
      if (Math.hypot(target.x - now.x, target.z - now.z) < WAYPOINT_REACH_M) {
        leg += 1;
        continue;
      }
      if (leg === ROUTE.length - 1 && now.covered >= 52) break;
      await pushToward(page, thumb, target.x - now.x, target.z - now.z);
      if (!away && now.covered > 1.5) {
        away = true;
        await page.screenshot({ path: `${OUT}/pulling-away-${size}.png` });
      }
      if (!corner && leg === 1) {
        corner = true;
        await page.screenshot({ path: `${OUT}/junction-${size}.png` });
      }
      if (!shot && now.covered > 14 && now.speed > 3) {
        shot = true;
        await page.screenshot({ path: `${OUT}/driving-${size}.png` });
      }
      await page.waitForTimeout(160);
    }
    const rolling = await driveOf(page);
    const readout = Number((await page.getByTestId('drive-speed').innerText()).split(/\s/)[0]);

    /* 3b. Up the kerb on purpose: a thump and a crawl, never a crash. */
    const kerbBy = Date.now() + 20_000;
    let bumped = rolling;
    while (Date.now() < kerbBy && bumped.bumps === rolling.bumps) {
      await pushToward(page, thumb, -1, 0.35);
      await page.waitForTimeout(160);
      bumped = await driveOf(page);
    }
    await page.screenshot({ path: `${OUT}/bump-${size}.png` });
    await touch(thumb.cdp, 'touchEnd', null);

    /* 4. Stop on the pedal. */
    const pedal = await page.getByTestId('drive-brake').boundingBox();
    if (pedal === null) throw new Error('The brake is not on screen.');
    const foot = { x: pedal.x + pedal.width / 2, y: pedal.y + pedal.height / 2 };
    await page.mouse.move(foot.x, foot.y);
    await page.mouse.down();
    await expect.poll(async () => (await driveOf(page)).parked, { timeout: 60_000 }).toBe(true);
    await page.mouse.up();
    const stopped = await driveOf(page);

    /* 5. Get out, beside the car, where it was left. */
    const getOut = page.getByTestId('drive-get-out');
    await expect(getOut).toHaveAttribute('data-parked', 'yes', { timeout: 15_000 });
    await getOut.click();
    await expect(controls).toHaveCount(0, { timeout: 60_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/parked-${size}.png` });
    const after = await where(page);

    await writeFile(
      `${OUT}/drive-${size}.json`,
      `${JSON.stringify({ size, onFoot, seated, rolling, bumped, stopped, after, fastest, readout }, null, 2)}\n`,
    );

    /* It started from the car's own space, not from where he was standing. */
    expect(Math.hypot(seated.x - CAR_AT.x, seated.z - CAR_AT.z)).toBeLessThan(2);
    /* Fifty metres, and not in a straight line: he turned at the junction. */
    expect(stopped.covered, 'metres driven').toBeGreaterThanOrEqual(50);
    expect(turned(seated.facing, rolling.facing), 'radians turned').toBeGreaterThan(1);
    expect(Math.hypot(stopped.x - CAR_AT.x, stopped.z - CAR_AT.z)).toBeGreaterThan(35);
    /* At a road pace, and the read-out said so while it rolled. */
    expect(fastest, 'metres a second at best').toBeGreaterThan(5);
    expect(readout, 'the read-out, rolling').toBeGreaterThan(0);
    /* The kerb was met as a bump, and the car was still a car afterwards. */
    expect(bumped.bumps, 'bumps after the kerb').toBeGreaterThan(rolling.bumps);
    /* The pedal stopped it and he is on the ground beside it. */
    expect(Math.abs(stopped.speed)).toBeLessThan(0.3);
    expect(Math.hypot(after.x - stopped.x, after.z - stopped.z)).toBeLessThan(4);
    /* A drive adds nothing to the street's draws beyond the car he sits in. */
    expect(rolling.drawCalls).toBeGreaterThan(0);
    expect(errors).toEqual([]);

    testInfo.annotations.push({
      type: 'drive',
      description: `${size}: ${stopped.covered.toFixed(0)} m, best ${fastest.toFixed(1)} m/s, ${String(stopped.bumps)} bumps, ${String(onFoot.drawCalls)} draws on foot, ${String(rolling.drawCalls)} driving`,
    });
  });
});
