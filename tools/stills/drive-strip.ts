/**
 * The drive as a strip of stills: at the door, getting in, pulling away, the
 * road, the junction, the bump, stopped, out.
 *
 *   flock -w 2400 /tmp/roomate-render.lock npx tsx tools/stills/drive-strip.ts \
 *     --url http://localhost:<port> --size 390x844 --out <dir> [--kind bicycle] [--only road,junction]
 *
 * The real street, the real stick and the real rule; `window.__drive.pace`
 * (dev server only) runs more of the drive per drawn frame, because a frame
 * here takes a second. Waits for the world to say it is ready.
 */

import { mkdirSync } from 'node:fs';
import { chromium, type CDPSession, type Page } from '@playwright/test';

function flag(name: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? undefined : process.argv[at + 1];
}

const URL_AT = flag('url') ?? 'http://localhost:5173';
const OUT = flag('out') ?? 'docs/screens/drive-city';
const KIND = flag('kind') ?? 'hatchback';
const HOUR = flag('hour') ?? '11';
const [W = 390, H = 844] = (flag('size') ?? '390x844').split('x').map(Number);
const ONLY = flag('only')?.split(',');
const PACE = Number(flag('pace') ?? '4');
/** `--lens x,y,z:x,y,z`: a still lens, from and to, to look into the cabin. The car is then not driven. */
const LENS = flag('lens')?.split(':');
const LIMIT_MS = Number(flag('limit') ?? '170') * 1000;

/** The courtesy car's own space, as `driveStreet.test.ts` holds it. */
const HOME = { x: -22.52, z: 20.6, facing: -Math.PI / 2 };
/** `--start x,z,facing` picks the drive up further on, so a long strip is split across holds. */
const START = flag('start')?.split(',').map(Number);
const SPACE =
  START === undefined
    ? HOME
    : { x: START[0] ?? HOME.x, z: START[1] ?? HOME.z, facing: START[2] ?? HOME.facing };
const ROUTE = [
  { x: -52, z: 21.2 },
  { x: -63.5, z: 36 },
  { x: -63.5, z: 60 },
] as const;
/** `--leg 1` begins at the turn, `--leg 3` goes straight to the bump. */
const FIRST_LEG = Number(flag('leg') ?? '0');
/** Stop once this picture is taken. */
const UNTIL = flag('until');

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

/** What `world/transit/driveBench.ts` hangs on the window, as this reads it. */
type Bench = typeof globalThis & {
  __drive?: {
    pace: number;
    readonly load: { getState: () => { readonly stage: string } };
    readonly driving: {
      getState: () => {
        readonly stage: string;
        readonly riding: unknown;
        readonly getIn: (vehicle: object) => void;
        readonly getOut: (parked: boolean) => void;
        readonly setBraking: (on: boolean) => void;
      };
    };
  };
};

interface Pose {
  readonly x: number;
  readonly z: number;
  readonly speed: number;
  readonly covered: number;
  readonly bumps: number;
  readonly facing: number;
  readonly yaw: number;
  readonly frames: number;
  /** Where the driver is drawn, and in which clip: a car with nobody in it is a failed still. */
  readonly body: readonly [number, number, number];
  readonly clip: string;
  readonly calls: number;
  readonly triangles: number;
}

async function pose(page: Page): Promise<Pose> {
  return page.evaluate(() => {
    const s = (window as unknown as { __roomatePerf?: Record<string, number> }).__roomatePerf ?? {};
    return {
      body: [s['bodyX'] ?? 0, s['bodyY'] ?? 0, s['bodyZ'] ?? 0],
      clip: String(s['bodyPose'] ?? ''),
      calls: s['drawCalls'] ?? 0,
      triangles: s['triangles'] ?? 0,
      x: s['x'] ?? 0,
      z: s['z'] ?? 0,
      speed: s['driveSpeedMps'] ?? 0,
      covered: s['driveCoveredM'] ?? 0,
      bumps: s['driveBumps'] ?? 0,
      facing: s['driveFacing'] ?? 0,
      yaw: s['cameraYaw'] ?? 0,
      frames: s['frames'] ?? 0,
    };
  });
}

async function touch(
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  at: { x: number; y: number } | null,
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at === null ? [] : [{ id: 1, x: at.x, y: at.y }],
  });
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const began = Date.now();
  const left = (): number => LIMIT_MS - (Date.now() - began);
  const browser = await chromium.launch({
    executablePath: process.env['PLAYWRIGHT_CHROMIUM'] ?? '/opt/pw-browsers/chromium',
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: W, height: H },
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: W < 1000,
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => console.log('page error:', error.message));
    page.on('console', (m) => {
      if (m.type() === 'error') console.log('console:', m.text().slice(0, 300));
    });
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});`,
    );
    const say = (what: string): void => {
      console.log(`${((Date.now() - began) / 1000).toFixed(0)}s ${what}`);
    };
    const shot = async (name: string): Promise<void> => {
      if (ONLY !== undefined && !ONLY.includes(name)) return;
      const file = `${OUT}/${KIND === 'hatchback' ? '' : `${KIND}-`}${LENS === undefined ? '' : 'cabin-'}${name}-${String(W)}x${String(H)}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 86, timeout: 60_000 });
      say(`${name}: ${JSON.stringify(await pose(page))}`);
    };

    await page.goto(
      `${URL_AT}/?debug=1&at=corner-shop&hour=${HOUR}${
        LENS === undefined ? '' : `&view=street&eye=${LENS[0] ?? ''}&look=${LENS[1] ?? ''}`
      }#play`,
    );
    await page.waitForFunction(
      () => (globalThis as Bench).__drive?.load.getState().stage === 'ready',
      undefined,
      {
        timeout: 150_000,
        polling: 500,
      },
    );
    say('ready');
    await page.evaluate((value) => {
      const bench = (globalThis as Bench).__drive;
      if (bench !== undefined) bench.pace = value;
    }, PACE);

    await page.evaluate(
      ([kindId, at]) => {
        (globalThis as Bench).__drive?.driving.getState().getIn({
          vehicleId: 'courtesy-1',
          kindId,
          colour: '#3f6f8c',
          label: kindId,
          ...at,
        });
      },
      [KIND, SPACE] as const,
    );
    await page.waitForTimeout(1500);
    await shot('entering');
    await page.waitForFunction(
      () => (globalThis as Bench).__drive?.driving.getState().stage === 'ready',
      undefined,
      { timeout: 60_000 },
    );
    say('at the wheel');
    await page.waitForTimeout(2500);
    await shot('seated');
    if (LENS !== undefined) return;

    /* `--leg 4`: neither driven nor bumped, only got out of. */
    if (FIRST_LEG < 4) {
      const box = await page.getByTestId('joystick').boundingBox();
      if (box === null) throw new Error('no stick');
      const cdp = await context.newCDPSession(page);
      const centre = { x: box.x + box.width / 2, y: box.y + box.height * 0.7 };
      const reach = Math.min(box.width, box.height) / 2 - 4;
      await touch(cdp, 'touchStart', centre);
      const push = async (dx: number, dz: number): Promise<Pose> => {
        const now = await pose(page);
        const yaw = (now.yaw * Math.PI) / 180;
        const length = Math.hypot(dx, dz) || 1;
        const wx = dx / length;
        const wz = dz / length;
        await touch(cdp, 'touchMove', {
          x: centre.x + (wx * Math.cos(yaw) - wz * Math.sin(yaw)) * reach,
          y: centre.y + (wx * Math.sin(yaw) + wz * Math.cos(yaw)) * reach,
        });
        return now;
      };

      const taken = new Set<string>();
      const once = async (name: string, when: boolean): Promise<void> => {
        if (!when || taken.has(name)) return;
        taken.add(name);
        await shot(name);
      };
      let leg = FIRST_LEG;
      while (left() > 25_000 && !(UNTIL !== undefined && taken.has(UNTIL))) {
        const now = await pose(page);
        const target = ROUTE[leg];
        if (target === undefined) break;
        if (Math.hypot(target.x - now.x, target.z - now.z) < 5) {
          leg += 1;
          continue;
        }
        await push(target.x - now.x, target.z - now.z);
        await once('pulling-away', now.covered > 1.5);
        await once('road', now.covered > 9 && Math.abs(now.speed) > 2);
        await once('junction', leg === 1 && Math.abs(now.facing - SPACE.facing) > 0.45);
        await once('street', leg === 2 && now.covered > 60);
        await page.waitForTimeout(120);
      }
      if (UNTIL !== undefined && taken.has(UNTIL)) return;
      const before = (await pose(page)).bumps;
      while (left() > 15_000 && (await pose(page)).bumps === before) {
        await push(-1, 0.35);
        await page.waitForTimeout(120);
      }
      await shot('bump');
      await touch(cdp, 'touchEnd', null);
    }
    await page.evaluate(() => {
      (globalThis as Bench).__drive?.driving.getState().setBraking(true);
    });
    await page.waitForTimeout(1500);
    await shot('braking');
    await page.evaluate(() => {
      (globalThis as Bench).__drive?.driving.getState().getOut(true);
    });
    await page.waitForTimeout(600);
    await shot('unbelting');
    await page.waitForFunction(
      () => (globalThis as Bench).__drive?.driving.getState().riding === null,
      undefined,
      {
        timeout: 25_000,
      },
    );
    await shot('getting-out');
    await page.waitForTimeout(4000);
    await shot('out');
  } finally {
    await browser.close();
  }
}

await main();
