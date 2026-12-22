/**
 * The drive as a strip of stills, each at a moment that was asked for: the
 * climb in and out by its beats, the road at a speed, the junction, the bump.
 *
 *   flock -w 2400 /tmp/roomate-render.lock npx tsx tools/stills/drive-strip.ts \
 *     --url http://localhost:<port> --part climb,out,road,turn,city,view --out <dir>
 *
 * The real street, the real stick and the real rule. The page's clock is
 * stepped by hand, a fixed bit for each drawn frame (`--step`, milliseconds),
 * and stands still while a picture is taken: a frame here takes a second, and
 * a car at 30 km/h would otherwise be photographed wherever it had got to.
 * Next to each picture it writes what the car, the map's `driveNow()` and the
 * panel said in that very frame.
 */

import { mkdirSync } from 'node:fs';
import { chromium, type CDPSession, type Page } from '@playwright/test';

function flag(name: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? undefined : process.argv[at + 1];
}

const URL_AT = flag('url') ?? 'http://localhost:5173';
const OUT = flag('out') ?? 'docs/screens/drive-city';
/** One or more, played one after the other in one page load: `--part city,turn`. */
const PARTS = (flag('part') ?? 'road').split(',');
const KIND = flag('kind') ?? 'hatchback';
const WHO = flag('who') ?? 'boss';
const HOUR = flag('hour') ?? '12';
const TAG = flag('tag') ?? '';
const [W = 390, H = 844] = (flag('size') ?? '390x844').split('x').map(Number);
const STEP_MS = Number(flag('step') ?? '100');
const LIMIT_MS = Number(flag('limit') ?? '170') * 1000;
/** `--lens x,y,z:x,y,z`: a still lens, from and to, to look at one thing. */
const LENS = flag('lens')?.split(':');
/** `--tune '[{"chase.sideDeg":0},{}]'`: numbers to try, a picture of each, for `--part look`. */
const TUNE = JSON.parse(flag('tune') ?? '[{}]') as readonly Record<string, unknown>[];

interface Place {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/** The courtesy car's own space, as `driveStreet.test.ts` holds it. */
const HOME: Place = { x: -22.52, z: 20.6, facing: -Math.PI / 2 };
/** Straights with room to get up to speed, tried in turn until one is clear. */
const STRAIGHTS: readonly Place[] = [
  { x: 50, z: 23.2, facing: -Math.PI / 2 },
  { x: -72, z: 23.2, facing: -Math.PI / 2 },
  { x: 72, z: 28.8, facing: Math.PI / 2 },
  { x: 50, z: 75.2, facing: -Math.PI / 2 },
];

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: WHO,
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
  __still?: { step: number; unseen: boolean; run: number };
  __drive?: {
    readonly now: () => { readonly speedMps: number; readonly x: number; readonly z: number };
    readonly load: { getState: () => { readonly stage: string } };
    readonly tune: Record<string, unknown>;
    readonly driving: {
      getState: () => {
        readonly stage: string;
        readonly riding: unknown;
        readonly getIn: (vehicle: object) => void;
        readonly getOut: (parked: boolean) => void;
        readonly stepOut: () => void;
        readonly setBraking: (on: boolean) => void;
      };
    };
  };
};

interface Reading {
  readonly frames: number;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly yaw: number;
  readonly bumps: number;
  readonly carKph: number;
  readonly mapKph: number;
  readonly panel: string;
  /** What the drive says is in the way, if anything. */
  readonly held: string;
  readonly beat: number;
  readonly clip: string;
  readonly calls: number;
  readonly triangles: number;
}

async function read(page: Page): Promise<Reading> {
  return page.evaluate(() => {
    const s = (window as unknown as { __roomatePerf?: Record<string, number> }).__roomatePerf ?? {};
    return {
      frames: s['frames'] ?? 0,
      x: s['x'] ?? 0,
      z: s['z'] ?? 0,
      facing: s['driveFacing'] ?? 0,
      yaw: s['cameraYaw'] ?? 0,
      bumps: s['driveBumps'] ?? 0,
      carKph: Math.round((s['driveSpeedMps'] ?? 0) * 36) / 10,
      mapKph: Math.round(((globalThis as Bench).__drive?.now().speedMps ?? 0) * 36) / 10,
      panel: document.querySelector('[data-testid=drive-speed] span')?.textContent ?? '',
      held: document.querySelector('[data-testid=drive-held]')?.textContent ?? '',
      beat: Math.round((s['driveBeat'] ?? 0) * 100) / 100,
      clip: String(s['bodyPose'] ?? ''),
      calls: s['drawCalls'] ?? 0,
      triangles: s['triangles'] ?? 0,
    };
  });
}

/** The page's clock, in our hands from the moment `__still` is set. */
const CLOCK = `(() => {
  const real = performance.now.bind(performance);
  const raf = window.requestAnimationFrame.bind(window);
  let at = null;
  performance.now = () => at ?? real();
  /* A frame is let through only while there are steps left to run: between them the game waits for us. */
  let open = true;
  window.requestAnimationFrame = (run) => {
    const go = (t) => (open ? run(at ?? t) : raf(go));
    return raf(go);
  };
  const tick = () => {
    const still = window.__still;
    open = !still || still.run > 0;
    if (still && open) {
      at = (at ?? real()) + still.step;
      still.run -= 1;
    }
    raf(tick);
  };
  raf(tick);
  /* Between two pictures nothing is drawn: the game runs, the software renderer rests. */
  const gl = WebGL2RenderingContext.prototype;
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const draw = gl[name];
    gl[name] = function (...args) {
      if (!window.__still?.unseen) draw.apply(this, args);
    };
  }
})();`;

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const began = Date.now();
  const left = (): number => LIMIT_MS - (Date.now() - began);
  const say = (what: string): void => {
    console.log(`${((Date.now() - began) / 1000).toFixed(0)}s ${what}`);
  };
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
      if (m.type() === 'error' && !m.text().includes('REFUSED')) console.log('console:', m.text());
    });
    await page.addInitScript(CLOCK);
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});`,
    );
    const lens =
      LENS === undefined ? '' : `&view=street&eye=${LENS[0] ?? ''}&look=${LENS[1] ?? ''}`;
    await page.goto(`${URL_AT}/?debug=1&at=corner-shop&hour=${HOUR}${lens}#play`);
    await page.waitForFunction(
      () => (globalThis as Bench).__drive?.load.getState().stage === 'ready',
      undefined,
      { timeout: 150_000, polling: 250 },
    );
    say('ready');

    /** Lets the game run free, this much of its own time a frame. */
    const pace = async (step: number): Promise<void> => {
      await page.evaluate((ms) => {
        (globalThis as Bench).__still = { step: ms, unseen: true, run: Number.MAX_SAFE_INTEGER };
      }, step);
    };
    /** Exactly this many frames, and then it waits. */
    const run = async (frames: number, step = STEP_MS, unseen = true): Promise<void> => {
      await page.evaluate(
        (still) => {
          (globalThis as Bench).__still = still;
        },
        { step, unseen, run: frames },
      );
      await page.waitForFunction(() => (globalThis as Bench).__still?.run === 0, undefined, {
        polling: 10,
      });
    };
    /** Runs a frame at a time until `when` says so. */
    const until = async (when: (r: Reading) => boolean, spare = 20_000): Promise<Reading> => {
      let last = await read(page);
      while (!when(last) && left() > spare) {
        await run(1);
        last = await read(page);
      }
      return last;
    };
    const shot = async (name: string): Promise<void> => {
      /* Drawn, and standing still for it: the second frame has the first one's shadows and post. */
      await run(3, 0, false);
      const file = `${OUT}/${TAG}${KIND === 'hatchback' ? '' : `${KIND}-`}${name}-${String(W)}x${String(H)}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 86, timeout: 60_000 });
      const r = await read(page);
      say(
        `${name}: car ${String(r.carKph)} km/h, driveNow ${String(r.mapKph)}, panel ${r.panel}; ${r.held === '' ? '' : `held: ${r.held}; `}` +
          `beat ${String(r.beat)} ${r.clip}; at ${r.x.toFixed(1)}, ${r.z.toFixed(1)}; ` +
          `${String(r.calls)} calls, ${String(r.triangles)} triangles; ${String(STEP_MS)} ms a step`,
      );
    };
    const getIn = async (at: Place): Promise<void> => {
      await page.evaluate(
        ([kindId, place]) => {
          (globalThis as Bench).__drive?.driving.getState().getIn({
            vehicleId: 'courtesy-1',
            kindId,
            colour: '#3f6f8c',
            label: 'Hatchback',
            ...place,
          });
        },
        [KIND, at] as const,
      );
    };
    const stage = (): Promise<string | undefined> =>
      page.evaluate(() => (globalThis as Bench).__drive?.driving.getState().stage);

    await run(1);
    const cdp: CDPSession = await context.newCDPSession(page);
    let thumbDown = false;
    const touch = async (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      at: { x: number; y: number } | null,
    ): Promise<void> => {
      /* A thumb that is not down cannot come up. */
      if (type === 'touchEnd' && !thumbDown) return;
      thumbDown = type !== 'touchEnd';
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: at === null ? [] : [{ id: 1, x: at.x, y: at.y }],
      });
    };
    const zone = await page.evaluate(() => {
      const box = document.querySelector('[data-testid=joystick]')?.getBoundingClientRect();
      return box === undefined ? null : { x: box.x, y: box.y, w: box.width, h: box.height };
    });
    if (zone === null) throw new Error('no stick');
    const centre = { x: zone.x + zone.w / 2, y: zone.y + zone.h * 0.7 };
    const reach = Math.min(zone.w, zone.h) / 2 - 4;
    /** Points the thumb a way in the world, as the picture shows it. */
    const push = async (r: Reading, wx: number, wz: number): Promise<void> => {
      const yaw = (r.yaw * Math.PI) / 180;
      const long = Math.hypot(wx, wz) || 1;
      const [dx, dz] = [wx / long, wz / long];
      await touch('touchMove', {
        x: centre.x + (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * reach,
        y: centre.y + (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * reach,
      });
    };
    const drivable = async (at: Place): Promise<void> => {
      await getIn(at);
      /* The climb has its own part: here it is run through, a contact to a frame. */
      await pace(1500);
      while ((await stage()) !== 'ready' && left() > 20_000) await page.waitForTimeout(50);
      await run(1);
      say(`at the wheel at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
    };
    const leave = async (): Promise<void> => {
      await touch('touchEnd', null);
      await page.evaluate(() => (globalThis as Bench).__drive?.driving.getState().stepOut());
      await run(2);
    };

    const tune = async (set: Record<string, unknown>): Promise<void> => {
      await page.evaluate((entries) => {
        for (const [path, value] of entries) {
          const keys = path.split('.');
          const last = keys.pop() ?? '';
          let at = (globalThis as Bench).__drive?.tune as Record<string, unknown>;
          for (const key of keys) at = at[key] as Record<string, unknown>;
          at[last] = value;
        }
      }, Object.entries(set));
    };
    const play = async (part: string): Promise<void> => {
      if (part === 'climb') {
        await getIn(HOME);
        for (const [name, beat] of [
          ['in-1-reach', 0.3],
          ['in-2-step', 0.75],
          ['in-3-climb', 1.9],
          ['in-4-seated', 3.5],
          ['in-5-belt', 4.9],
        ] as const) {
          await until((r) => r.beat >= beat);
          await shot(name);
        }
        return;
      }
      if (part === 'out') {
        await getIn(HOME);
        await pace(400);
        while ((await stage()) !== 'ready' && left() > 40_000) await page.waitForTimeout(100);
        await page.evaluate(() => {
          (globalThis as Bench).__drive?.driving.getState().getOut(true);
        });
        await run(1);
        await until((r) => r.beat < 1);
        for (const [name, beat] of [
          ['out-1-unbelt', 0.5],
          ['out-2-climb', 2.2],
          ['out-3-stood', 3.7],
        ] as const) {
          await until((r) => r.beat >= beat);
          await shot(name);
        }
        return;
      }

      if (part === 'road') {
        const only = flag('only');
        const speeds: [string, number][] = [
          ['road-30', 30],
          ['road-top', 43.5],
        ];
        const wanted = speeds.filter(([name]) => only === undefined || only === name);
        for (const at of STRAIGHTS) {
          if (wanted.length === 0 || left() < 40_000) break;
          await drivable(at);
          await touch('touchStart', centre);
          const start = await read(page);
          let next = wanted[0];
          while (next !== undefined && left() > 25_000) {
            const [name, kph] = next;
            const r = await read(page);
            await push(r, Math.sin(at.facing), Math.cos(at.facing));
            console.log(
              `  ${String(r.carKph)} km/h at ${r.x.toFixed(1)}, ${r.z.toFixed(1)} ${r.held}`,
            );
            if (r.carKph >= kph) {
              await shot(name);
              wanted.shift();
              next = wanted[0];
            } else if (r.held !== '' || r.bumps > start.bumps || Math.abs(r.x - at.x) > 48) {
              /* Held up in a queue at the lights: another street is quicker than waiting. */
              break;
            } else await run(1);
          }
          if (wanted.length === 0) {
            await page.evaluate(() => {
              (globalThis as Bench).__drive?.driving.getState().setBraking(true);
            });
            await until((r) => r.carKph < 25);
            await shot('road-braking');
          }
          await leave();
        }
        if (wanted.length > 0) say(`never got to: ${wanted.map(([name]) => name).join(', ')}`);
        return;
      }

      if (part === 'turn') {
        /* Full lock at the crossing by the corner shop, at road speed: the car must stay in the picture. */
        const at: Place = { x: 20, z: 23.2, facing: -Math.PI / 2 };
        await drivable(at);
        await touch('touchStart', centre);
        const begun = await read(page);
        const names = ['turn-1', 'turn-2', 'turn-3'];
        const angles = [0.35, 0.9, 1.4];
        while (left() > 25_000 && names.length > 0) {
          const r = await read(page);
          const turned = Math.abs(r.facing - at.facing);
          console.log(
            `  ${String(r.carKph)} km/h at ${r.x.toFixed(1)}, ${r.z.toFixed(1)} turned ${turned.toFixed(2)}`,
          );
          if (r.x > 8) await push(r, -1, 0);
          else await push(r, 0, 1);
          if (turned >= (angles[0] ?? 9)) {
            angles.shift();
            await shot(names.shift() ?? 'turn');
          }
          if (r.bumps > begun.bumps) break;
          await run(1);
        }
        if (names.length > 0) say(`never turned: ${names.join(', ')}`);
        return;
      }

      if (part === 'held') {
        /* Over the mid-block zebra outside home again and again: who holds him, how long, does he get his turn. */
        for (let pass = 1; left() > 25_000; pass += 1) {
          /* From his own bay: put down in the lane, he can land on somebody. */
          await drivable(HOME);
          await touch('touchStart', centre);
          const from = await read(page);
          let r = from;
          let since: { readonly who: string; readonly beat: number } | null = null;
          while (left() > 20_000 && r.x > -44) {
            await push(r, -1, Math.abs(r.x - from.x) < 9 ? 0.3 : 0);
            await run(1);
            r = await read(page);
            if (since !== null && r.held !== since.who) {
              say(`  held ${(r.beat - since.beat).toFixed(1)} s by: ${since.who}`);
              since = null;
            }
            if (since === null && r.held !== '') since = { who: r.held, beat: r.beat };
          }
          if (since !== null)
            say(`  still held, ${(r.beat - since.beat).toFixed(1)} s so far, by: ${since.who}`);
          const how = r.x > -44 ? `NOT over, at ${r.x.toFixed(1)}` : 'over';
          say(`pass ${String(pass)}: ${how} after ${(r.beat - from.beat).toFixed(1)} s`);
          await leave();
        }
        return;
      }

      if (part === 'roof') {
        /* Walked round the car while he sits in it: out of the window, through the glass, over the roof. */
        await drivable(HOME);
        await run(25);
        for (const [name, sideDeg, upM, pitchDeg] of [
          ['roof-side', 70, 1.7, 6],
          ['roof-front', 160, 1.7, 6],
          ['roof-above', 35, 3.2, 26],
        ] as const) {
          await tune({
            'chase.sideDeg': sideDeg,
            'chase.upright.backM': 4.6,
            'chase.upright.upM': upM,
            'chase.upright.pitchDeg': pitchDeg,
            'chase.upright.fov': 50,
          });
          await run(3);
          await shot(name);
        }
        return;
      }

      if (part === 'look') {
        /* The same place standing, then the same road flat out, once for each set of numbers. */
        await drivable(HOME);
        for (const [i, set] of TUNE.entries()) {
          await tune(set);
          await run(i === 0 ? 25 : 16);
          await shot(`look-${String(i)}-standing`);
        }
        await leave();
        await drivable({ x: 72, z: 23.2, facing: -Math.PI / 2 });
        await tune(TUNE[0] ?? {});
        await touch('touchStart', centre);
        let last = await read(page);
        while (last.carKph < 43 && left() > 30_000) {
          await push(last, -1, 0);
          await run(1);
          last = await read(page);
        }
        for (const [i, set] of TUNE.entries()) {
          await tune(set);
          await run(i === 0 ? 1 : 8);
          await shot(`look-${String(i)}-at-44`);
        }
        return;
      }

      if (part === 'city') {
        await drivable(HOME);
        /* His window down, the roof open and him settled under it. */
        await run(Math.ceil(2500 / STEP_MS));
        await shot('seated');
        await touch('touchStart', centre);
        const begun = await read(page);
        let heldShot = false;
        const went = (r: Reading): number => Math.hypot(r.x - begun.x, r.z - begun.z);
        let moving = false;
        let told = '';
        while (left() > 25_000) {
          const r = await read(page);
          await push(r, -1, went(r) < 9 ? 0.3 : 0);
          /* Who holds the car, and for how long, by the drive's own clock. */
          const state = `${r.held === '' ? 'free' : r.held} at ${r.x.toFixed(1)}`;
          if (state !== told)
            console.log(`  ${String(r.beat)} s: ${state}, ${String(r.carKph)} km/h`);
          told = state;
          if (r.held !== '' && !heldShot) {
            heldShot = true;
            await shot('held');
          }
          if (!moving && went(r) > 2) {
            moving = true;
            await shot('pulling-away');
          }
          if (r.bumps > begun.bumps || went(r) > 20) break;
          await run(1);
        }
        await shot('street');
        /* Off the stick and on the brake: how far it takes to stand still. */
        await touch('touchEnd', null);
        const from = await read(page);
        await page.evaluate(() => {
          (globalThis as Bench).__drive?.driving.getState().setBraking(true);
        });
        const stood = await until((r) => Math.abs(r.carKph) < 0.3);
        await page.evaluate(() => {
          (globalThis as Bench).__drive?.driving.getState().setBraking(false);
        });
        if (Math.abs(stood.carKph) >= 0.3) {
          say(`ran out of time braking, still at ${String(stood.carKph)} km/h`);
          return;
        }
        const over = Math.hypot(stood.x - from.x, stood.z - from.z).toFixed(1);
        say(`stopped from ${String(from.carKph)} km/h in ${over} m`);
        await shot('stopped');
        return;
      }

      /* `view`: at the kerb and standing, for the framing alone. */
      await drivable(HOME);
      await run(25);
      await shot('view');
    };
    const profile = async (part: string): Promise<void> => {
      if (!process.argv.includes('--profile')) return play(part);
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.start');
      await play(part);
      const { profile: taken } = await cdp.send('Profiler.stop');
      const own = new Map<string, number>();
      const at = new Map(taken.nodes.map((node) => [node.id, node.callFrame] as const));
      (taken.samples ?? []).forEach((id, i) => {
        const frame = at.get(id);
        const name = `${frame?.functionName ?? '?'} ${frame?.url.split('/').pop() ?? ''}:${String(frame?.lineNumber)}`;
        own.set(name, (own.get(name) ?? 0) + (taken.timeDeltas?.[i] ?? 0) / 1000);
      });
      for (const [name, ms] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 25))
        console.log(`  ${ms.toFixed(0)} ms ${name}`);
    };
    for (const part of PARTS) {
      say(`part ${part}`);
      await profile(part);
      await leave();
    }
  } finally {
    await browser.close();
  }
}

await main();
