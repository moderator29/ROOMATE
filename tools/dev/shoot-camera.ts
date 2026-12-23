/**
 * The camera, measured: the raccoon stood at a fixed set of places in the
 * flat, one still at each, with his box on screen read off the rig.
 *
 *   flock -w 1500 /tmp/roomate-render.lock pnpm exec tsx tools/dev/shoot-camera.ts \
 *     http://localhost:5305 docs/screens/t22-controls after 390x844
 *
 * One browser, one page a size. Each still is `<label>-<place>-<size>.jpg`;
 * the numbers go to `<label>-<size>.json` and a sheet of all the stills to
 * `<label>-sheet-<size>.jpg`. Needs `?debug=1`, which is where the rig
 * publishes the box and `LocalPlayer` takes a place to stand.
 */

import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from '@playwright/test';

const [base, outDir, label = 'shot', sizeList = '390x844', only] = process.argv.slice(2);
if (base === undefined || outDir === undefined) {
  console.error('Usage: tsx tools/dev/shoot-camera.ts <baseUrl> <outDir> <label> <sizes> [places]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

/** Where he stands: lane `world`'s seven and the bedside. `facing` in degrees, 0 towards +Z; left out, he faces the lens. */
interface Place {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing?: number | undefined;
}
const FACES_LENS = 45;
const PLACES: readonly Place[] = [
  { id: 'hall', x: 1.3, z: 2.6 },
  { id: 'living-a', x: 3.6, z: 2.0 },
  { id: 'living-b', x: 5.2, z: 3.2 },
  { id: 'kitchen', x: 10.2, z: 2.2 },
  { id: 'bathroom', x: 10.5, z: 7.8 },
  { id: 'bedroom-a', x: 2.4, z: 7.8 },
  { id: 'bedside', x: 2.2, z: 7.2 },
  { id: 'bedroom-c', x: 13.4, z: 7.8 },
  /* The east edge: what is seen through the faded outer wall. */
  { id: 'study', x: 13.6, z: 2.6 },
  { id: 'terrace', x: 16.4, z: 2.4 },
  /* At the cooker, his back to the lens, the long counter between them. */
  { id: 'cooker', x: 10.4, z: 1.25, facing: 180 },
];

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
    reducedMotion: false,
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

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Reading {
  readonly frames: number;
  readonly x: number;
  readonly z: number;
  readonly cameraDistance: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly cameraLevel: string;
  readonly cameraPitch: number;
  readonly cameraFov: number;
  readonly cameraArm: number;
  readonly cameraArmWanted: number;
  readonly playerBox: Box;
}

async function reading(page: Page): Promise<Reading> {
  return page.evaluate(() => {
    const s = (window as unknown as { __roomatePerf: Reading }).__roomatePerf;
    return {
      frames: s.frames,
      x: s.x,
      z: s.z,
      cameraDistance: s.cameraDistance,
      drawCalls: s.drawCalls,
      triangles: s.triangles,
      cameraLevel: s.cameraLevel,
      cameraPitch: s.cameraPitch,
      cameraFov: s.cameraFov,
      cameraArm: s.cameraArm,
      cameraArmWanted: s.cameraArmWanted,
      playerBox: { ...s.playerBox },
    };
  });
}

async function afterFrames(page: Page, count: number): Promise<void> {
  const { frames } = await reading(page);
  await page.waitForFunction(
    (target) => (window as unknown as { __roomatePerf: Reading }).__roomatePerf.frames >= target,
    frames + count,
    { timeout: 90_000 },
  );
}

/** His own body is in the scene where the game says it is, drawn solid. */
async function seated(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const host = window as unknown as {
        __roomatePerf: { bodyX: number; bodyZ: number };
        __roomateSkins: () => {
          at: number[];
          hiddenBy: string[];
          materials: { opacity: number; visible: boolean }[];
        }[];
      };
      const { bodyX, bodyZ } = host.__roomatePerf;
      return host
        .__roomateSkins()
        .some(
          (skin) =>
            Math.hypot((skin.at[0] ?? 0) - bodyX, (skin.at[2] ?? 0) - bodyZ) < 0.9 &&
            skin.hiddenBy.length === 0 &&
            skin.materials.every((m) => m.visible && m.opacity >= 0.99),
        );
    },
    undefined,
    { timeout: 60_000 },
  );
}

/**
 * `SHOOT_PAIR="0.2,0.25"`: at each place the moment is held and the same
 * instant is taken at each share, so the two stills differ in the framing
 * and in nothing else: one hour, one pose, everyone where they stood. The
 * stills are what the browser drew, untouched. Written as
 * `<label>-<percent>-<place>-<size>.jpg` with a json a share, which is what
 * `pair-sheet.ts` reads.
 */
async function shootPair(
  page: Page,
  shares: readonly number[],
  { w, h }: { readonly w: number; readonly h: number },
): Promise<void> {
  const rows = new Map<number, unknown[]>(shares.map((share) => [share, []]));
  for (const place of wanted) {
    await page.evaluate(
      ({ x, z, facing }) => {
        const host = window as unknown as {
          __roomateHold: (on: boolean) => void;
          __roomatePlace: (x: number, z: number, facing: number) => void;
        };
        host.__roomateHold(false);
        host.__roomatePlace(x, z, facing);
      },
      { x: place.x, z: place.z, facing: ((place.facing ?? FACES_LENS) * Math.PI) / 180 },
    );
    /* Enough of the game for his step to end and the keys to name what is near him. */
    await afterFrames(page, 8);
    await seated(page);
    await page.evaluate(() => {
      (window as unknown as { __roomateHold: (on: boolean) => void }).__roomateHold(true);
    });
    for (const share of shares) {
      await page.evaluate((value) => {
        (window as unknown as { __roomateShare: (share: number) => void }).__roomateShare(value);
      }, share);
      await afterFrames(page, 14);
      const now = await reading(page);
      const { box, blocked, clock } = await page.evaluate(() => {
        const host = window as unknown as {
          __roomateDrawnBox: () => (Box & { metres: number }) | null;
          __roomateBlocked: () => number;
        };
        return {
          box: host.__roomateDrawnBox(),
          blocked: host.__roomateBlocked(),
          clock: document.querySelector('[data-testid="hud-clock"]')?.textContent ?? null,
        };
      });
      if (box === null) throw new Error(`${place.id}: he is not drawn`);
      const heightPx = Math.round((box.bottom - box.top) * 10) / 10;
      const row = {
        id: place.id,
        heightPx,
        share: Math.round((heightPx / h) * 1000) / 10,
        inFrame: box.left >= 0 && box.top >= 0 && box.right <= w && box.bottom <= h,
        measured: 'drawn',
        metres: box.metres,
        /** Of his feet, chest and head, how many have something solid in front of them. */
        blocked,
        feetPx: Math.round(box.bottom),
        cameraDistance: Math.round(now.cameraDistance * 100) / 100,
        clock,
        box,
      };
      rows.get(share)?.push(row);
      const percent = String(Math.round(share * 100));
      await page.screenshot({
        path: join(outDir ?? '.', `${label}-${percent}-${place.id}-${String(w)}x${String(h)}.jpg`),
        type: 'jpeg',
        quality: 84,
      });
      console.log(
        `${String(w)}x${String(h)} ${place.id.padEnd(10)} asked ${percent}% drawn ${String(heightPx)} px ${row.share.toFixed(1)}% ${row.inFrame ? 'whole' : 'CROPPED'}, in front of him ${String(blocked)} of 3, arm ${row.cameraDistance.toFixed(2)} m, ${clock ?? 'no clock'}`,
      );
    }
  }
  for (const [share, found] of rows)
    writeFileSync(
      join(
        outDir ?? '.',
        `${label}-${String(Math.round(share * 100))}-${String(w)}x${String(h)}.json`,
      ),
      `${JSON.stringify(found, null, 2)}\n`,
    );
}

const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
  ...(existsSync(bundled) ? { executablePath: bundled } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
});

/**
 * A walk through the flat, a step at a time: hall, living room, kitchen,
 * along the corridor, bedroom A to its bed, back, and bedroom C. With
 * `SHOOT_ROUTE=1` the shooter takes no stills: it walks this once and
 * counts the steps where something stands between the lens and him.
 * `SHOOT_LEGS="0-7"` walks only those legs of it. `SHOOT_ARRIVE=1` takes the
 * three stills of the first look instead.
 */
const ROUTE: readonly (readonly [number, number])[] = [
  [1.3, 2.6],
  [3.6, 2.0],
  [5.2, 3.2],
  [7.4, 2.6],
  [10.2, 2.2],
  [10.2, 4.4],
  [10.0, 5.5],
  [5.0, 5.5],
  [2.6, 5.5],
  [2.6, 6.6],
  [2.4, 7.8],
  [2.6, 5.5],
  [11.0, 5.5],
  [12.8, 5.6],
  [13.2, 6.6],
  [13.4, 7.8],
];
const STEP_M = 0.35;

/*
 * Another place than the flat: `SHOOT_PLACE=<place id>` opens it through the
 * dev server's `?at=place:` entry, and `SHOOT_SPOTS="name:x,z;name:x,z"`
 * says where he stands in it, with a third number for the way he faces. Nothing here knows the flat's rooms then.
 */
const elsewhere = process.env['SHOOT_PLACE'];
const spots: readonly Place[] = (process.env['SHOOT_SPOTS'] ?? '')
  .split(';')
  .filter((spot) => spot.includes(':'))
  .map((spot) => {
    const [id = 'spot', at = '0,0'] = spot.split(':');
    const [x = 0, z = 0, facing] = at.split(',').map(Number);
    return { id, x, z, facing };
  });

/* The eight in the flat's rooms are the fixed set; the east edge is asked for by name. */
const wanted =
  spots.length > 0
    ? spots
    : only === undefined
      ? PLACES.filter((p) => !['study', 'terrace', 'cooker'].includes(p.id))
      : PLACES.filter((p) => only.split(',').includes(p.id));

for (const size of sizeList.split(',')) {
  const [w = 390, h = 844] = size.split('x').map(Number);
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    hasTouch: Math.min(w, h) < 900,
    isMobile: Math.min(w, h) < 500,
  });
  const page = await context.newPage();
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  const entry =
    elsewhere === undefined || elsewhere === '' ? '' : `&at=place:${encodeURIComponent(elsewhere)}`;
  if (process.env['SHOOT_ARRIVE'] === '1') {
    /* Every change of cover and of the look, with the frame and the time it happened. */
    await page.addInitScript(() => {
      const host = window as unknown as {
        __arriveLog: string[];
        __roomatePerf?: { frames: number; arrivalLook: number };
      };
      host.__arriveLog = [];
      let last = '';
      const watch = (): void => {
        const perf = host.__roomatePerf;
        const state = `reveal ${document.querySelector('[data-testid="game-reveal"]')?.getAttribute('data-phase') ?? 'gone'}, curtain ${document.querySelector('[data-testid="flat-curtain"]') === null ? 'gone' : 'up'}, look ${perf === undefined ? 'none' : perf.arrivalLook.toFixed(2)}`;
        if (state !== last) {
          last = state;
          host.__arriveLog.push(
            `${Math.round(performance.now())} ms, frame ${String(perf?.frames ?? 0)}: ${state}`,
          );
        }
        window.requestAnimationFrame(watch);
      };
      window.requestAnimationFrame(watch);
    });
  }
  /* Measured stills leave the first look out (`arrive=0`); `SHOOT_ARRIVE` is the take of it. */
  const firstLook = process.env['SHOOT_ARRIVE'] === '1' ? '' : '&arrive=0';
  await page.goto(`${base}/?debug=1${entry}${firstLook}${process.env['SHOOT_QUERY'] ?? ''}#play`);
  if (process.env['SHOOT_ARRIVE'] === '1') {
    /*
     * `SHOOT_ARRIVE=1`: the first look, in three stills: under the loading
     * card, the moment the room is uncovered (the lens a quarter to his front, the hold not
     * yet begun), and behind him again once he has walked. Each with the
     * lens's bearing and how much of the turn is left.
     */
    const look = async (name: string): Promise<void> => {
      const read = await page.evaluate(() => {
        const s = (
          window as unknown as {
            __roomatePerf: { cameraYaw: number; arrivalLook: number; facing: number };
          }
        ).__roomatePerf;
        return {
          yaw: s.cameraYaw,
          left: s.arrivalLook,
          facing: (s.facing * 180) / Math.PI,
          curtain:
            document.querySelector('[data-testid="flat-curtain"], [data-testid="game-reveal"]') !==
            null,
        };
      });
      await page.screenshot({
        path: join(outDir, `${label}-${name}-${size}.jpg`),
        type: 'jpeg',
        quality: 72,
      });
      console.log(
        `${size} ${name}: cover ${read.curtain ? 'up' : 'gone'}, lens bearing ${read.yaw.toFixed(1)}, he faces ${read.facing.toFixed(1)}, turn left ${read.left.toFixed(2)}`,
      );
    };
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForFunction(
      () =>
        ((window as unknown as { __roomatePerf?: { frames: number } }).__roomatePerf?.frames ?? 0) >
        2,
      undefined,
      { timeout: 120_000 },
    );
    await look('1-covered');
    for (const cover of ['game-reveal', 'flat-curtain']) {
      await page.waitForSelector(`[data-testid="${cover}"]`, {
        state: 'detached',
        timeout: 120_000,
      });
    }
    await look('2-uncovered');
    await page.keyboard.down('KeyW');
    await afterFrames(page, 3);
    await page.keyboard.up('KeyW');
    await page.waitForFunction(
      () =>
        (window as unknown as { __roomatePerf: { arrivalLook: number } }).__roomatePerf
          .arrivalLook === 0,
      undefined,
      { timeout: 90_000 },
    );
    await afterFrames(page, 6);
    await look('3-after-walking');
    const log = await page.evaluate(
      () => (window as unknown as { __arriveLog: string[] }).__arriveLog,
    );
    console.log(log.join('\n'));
    await context.close();
    continue;
  }

  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForFunction(
    () => {
      const s = (window as unknown as { __roomatePerf?: { x: number; raccoonsArriving: number } })
        .__roomatePerf;
      return s !== undefined && s.x !== 0 && s.raccoonsArriving === 0;
    },
    undefined,
    { timeout: 150_000 },
  );
  await page
    .waitForSelector('[data-testid="flat-curtain"]', { state: 'detached', timeout: 60_000 })
    .catch(() => undefined);

  /* The first look on arrival is a turn of its own: stills wait until it is over. */
  await page.waitForFunction(
    () =>
      ((window as unknown as { __roomatePerf: { arrivalLook?: number } }).__roomatePerf
        .arrivalLook ?? 0) === 0,
    undefined,
    { timeout: 90_000 },
  );

  /* The game's own word that the world is drawn and the home is dressed, never a number of seconds. */
  await page.waitForFunction(
    () => {
      const s = (
        window as unknown as {
          __roomatePerf: { worldStage?: string; dressingDue?: number; dressingIn?: number };
        }
      ).__roomatePerf;
      return (s.worldStage ?? 'ready') === 'ready' && (s.dressingIn ?? 0) >= (s.dressingDue ?? 0);
    },
    undefined,
    { timeout: 120_000 },
  );

  const pair = process.env['SHOOT_PAIR'];
  if (pair !== undefined && pair !== '') {
    await shootPair(page, pair.split(',').map(Number), { w, h });
    await context.close();
    continue;
  }

  const strip = process.env['SHOOT_STRIP'];
  if (strip !== undefined && strip !== '') {
    /*
     * `SHOOT_STRIP=x1,z1,x2,z2`: he walks that leg in short steps and a still
     * is taken every other step, so a piece going and coming back as he
     * passes behind it can be seen frame by frame.
     */
    const [ax = 0, az = 0, bx = 0, bz = 0] = strip.split(',').map(Number);
    const count = 12;
    const cells: string[] = [];
    for (let i = 0; i <= count; i += 1) {
      const x = ax + ((bx - ax) * i) / count;
      const z = az + ((bz - az) * i) / count;
      await page.evaluate(
        ({ px, pz, facing }) => {
          (
            window as unknown as { __roomatePlace?: (x: number, z: number, f: number) => void }
          ).__roomatePlace?.(px, pz, facing);
        },
        { px: x, pz: z, facing: Math.atan2(bx - ax, bz - az) },
      );
      await afterFrames(page, 2);
      if (i % 2 === 1) continue;
      const hidden = await page.evaluate(
        () => (window as unknown as { __roomateBlocked?: () => number }).__roomateBlocked?.() ?? -1,
      );
      const shot = await page.screenshot({ type: 'jpeg', quality: 60 });
      cells.push(
        `<figure><img src="data:image/jpeg;base64,${shot.toString('base64')}"><figcaption>${x.toFixed(2)}, ${z.toFixed(2)}: ${String(hidden)} of 3 in front</figcaption></figure>`,
      );
    }
    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: Math.ceil(w * 0.45 * cells.length + 80), height: 500 });
    await sheet.setContent(
      `<style>body{margin:8px;background:#14182b;color:#fff;font:13px sans-serif;display:flex;gap:6px}figure{margin:0}img{width:${String(Math.round(w * 0.45))}px;display:block}figcaption{padding:4px 0}</style>${cells.join('')}`,
    );
    await sheet.screenshot({
      path: join(outDir, `${label}-strip-${size}.jpg`),
      type: 'jpeg',
      quality: 72,
      fullPage: true,
    });
    console.log(`${size} strip ${strip}: ${String(cells.length)} frames`);
    await context.close();
    continue;
  }

  if (process.env['SHOOT_ROUTE'] === '1') {
    let steps = 0;
    let any = 0;
    let most = 0;
    let points = 0;
    const where: string[] = [];
    /* `SHOOT_LEGS="0-7"`: part of the route, so one walk fits one turn of the lock. */
    const [firstLeg = 0, lastLeg = ROUTE.length - 2] = (process.env['SHOOT_LEGS'] ?? '')
      .split('-')
      .filter((part) => part !== '')
      .map(Number);
    for (let leg = firstLeg; leg <= lastLeg && leg + 1 < ROUTE.length; leg += 1) {
      const [ax = 0, az = 0] = ROUTE[leg] ?? [];
      const [bx = 0, bz = 0] = ROUTE[leg + 1] ?? [];
      const length = Math.hypot(bx - ax, bz - az);
      const count = Math.max(1, Math.round(length / STEP_M));
      for (let i = 1; i <= count; i += 1) {
        const x = ax + ((bx - ax) * i) / count;
        const z = az + ((bz - az) * i) / count;
        await page.evaluate(
          ({ px, pz, facing }) => {
            (
              window as unknown as { __roomatePlace?: (x: number, z: number, f: number) => void }
            ).__roomatePlace?.(px, pz, facing);
          },
          { px: x, pz: z, facing: Math.atan2(bx - ax, bz - az) },
        );
        await afterFrames(page, 2);
        const hidden = await page.evaluate(
          () =>
            (window as unknown as { __roomateBlocked?: () => number }).__roomateBlocked?.() ?? -1,
        );
        steps += 1;
        points += Math.max(hidden, 0);
        if (hidden > 0) {
          any += 1;
          where.push(`${x.toFixed(1)},${z.toFixed(1)}:${String(hidden)}`);
        }
        if (hidden >= 2) most += 1;
      }
    }
    const line = `${size} route ${process.env['SHOOT_QUERY'] ?? ''} legs ${String(firstLeg)} to ${String(lastLeg)}: ${String(steps)} steps, something in front of him at ${String(any)} (${((any / steps) * 100).toFixed(0)}%), two or more of feet, chest and head at ${String(most)}, ${String(points)} of ${String(steps * 3)} points`;
    console.log(line);
    console.log(where.join(' '));
    writeFileSync(join(outDir, `${label}-route-${size}.txt`), `${line}\n${where.join(' ')}\n`);
    await context.close();
    continue;
  }

  const rows: (Reading & {
    id: string;
    heightPx: number;
    share: number;
    inFrame: boolean;
    measured: string;
    feetPx: number;
    controlsTop: number | null;
    metres: number | null;
    drawnBox: Box | null;
  })[] = [];
  for (const place of wanted) {
    await page.evaluate(
      ({ x, z, facing }) => {
        (
          window as unknown as { __roomatePlace?: (x: number, z: number, facing: number) => void }
        ).__roomatePlace?.(x, z, facing);
      },
      { x: place.x, z: place.z, facing: ((place.facing ?? FACES_LENS) * Math.PI) / 180 },
    );
    /* The follow, the arm and the fit all ease: give them their time. */
    await afterFrames(page, 26);
    /*
     * Never a picture of a raccoon on a timer: wait until his body is in the
     * scene where the game says it is, drawn solid. A still taken before
     * that proves nothing about the camera.
     */
    await page
      .waitForFunction(
        () => {
          const host = window as unknown as {
            __roomatePerf: { bodyX: number; bodyZ: number };
            __roomateSkins?: () => {
              at: number[];
              hiddenBy: string[];
              materials: { opacity: number; visible: boolean }[];
            }[];
          };
          const skins = host.__roomateSkins?.();
          if (skins === undefined) return true;
          const { bodyX, bodyZ } = host.__roomatePerf;
          return skins.some(
            (skin) =>
              Math.hypot((skin.at[0] ?? 0) - bodyX, (skin.at[2] ?? 0) - bodyZ) < 0.9 &&
              skin.hiddenBy.length === 0 &&
              skin.materials.every((m) => m.visible && m.opacity >= 0.99),
          );
        },
        undefined,
        { timeout: 60_000 },
      )
      .catch(() => {
        console.log(`${place.id}: his body was not drawn solid within a minute`);
      });
    const now = await reading(page);
    /* The body as drawn, when the page can say; the rig's own box of the intended height otherwise. */
    const drawn = await page.evaluate(
      () =>
        (
          window as unknown as { __roomateDrawnBox?: () => (Box & { metres?: number }) | null }
        ).__roomateDrawnBox?.() ?? null,
    );
    const box = drawn ?? now.playerBox;
    /* Where the controls along the bottom begin, so his feet can be shown to stand above them. */
    const controlsTop = await page.evaluate(() => {
      const tops = ['hud-actions', 'joystick-pad', 'go-key']
        .map((id) => document.querySelector(`[data-testid="${id}"]`)?.getBoundingClientRect().top)
        .filter((top): top is number => top !== undefined && top > window.innerHeight / 2);
      return tops.length === 0 ? null : Math.round(Math.min(...tops));
    });
    const heightPx = Math.round(box.bottom - box.top);
    rows.push({
      id: place.id,
      ...now,
      heightPx,
      share: Math.round((heightPx / h) * 1000) / 10,
      inFrame: box.left >= 0 && box.top >= 0 && box.right <= w && box.bottom <= h,
      measured: drawn === null ? 'intended' : 'drawn',
      feetPx: Math.round(box.bottom),
      controlsTop,
      metres: drawn?.metres ?? null,
      drawnBox: drawn,
    });
    await page.screenshot({
      path: join(outDir, `${label}-${place.id}-${size}.jpg`),
      type: 'jpeg',
      quality: 70,
    });
  }
  writeFileSync(join(outDir, `${label}-${size}.json`), `${JSON.stringify(rows, null, 2)}\n`);
  for (const row of rows) {
    console.log(
      `${size} ${row.id.padEnd(10)} height ${String(row.heightPx).padStart(4)} px (${row.share.toFixed(1)}%) ` +
        `${row.measured}${row.metres === null ? '' : ` ${String(row.metres)} m`} feet ${String(row.feetPx)} controls ${String(row.controlsTop)} ` +
        `${row.inFrame ? 'whole' : 'CROPPED'} dist ${row.cameraDistance.toFixed(2)} ` +
        `arm ${row.cameraArm.toFixed(2)}/${row.cameraArmWanted.toFixed(2)} pitch ${row.cameraPitch.toFixed(1)} fov ${row.cameraFov.toFixed(0)} draws ${String(row.drawCalls)} tris ${String(row.triangles)}`,
    );
  }

  /* One sheet of the stills, each with its place and its number under it. */
  const cells = rows
    .map((row) => {
      const data = readFileSync(join(outDir, `${label}-${row.id}-${size}.jpg`)).toString('base64');
      return `<figure><img src="data:image/jpeg;base64,${data}"><figcaption>${row.id}: ${String(row.heightPx)} px, ${row.share.toFixed(1)}%${row.inFrame ? '' : ', cropped'}</figcaption></figure>`;
    })
    .join('');
  const scale = w > h ? 0.4 : 0.6;
  const sheet = await context.newPage();
  await sheet.setViewportSize({ width: Math.ceil(w * scale * 4 + 50), height: 800 });
  await sheet.setContent(
    `<style>body{margin:8px;background:#14182b;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(4,max-content);gap:8px}figure{margin:0}img{width:${String(Math.round(w * scale))}px;display:block}figcaption{padding:4px 0}</style>${cells}`,
  );
  await sheet.screenshot({
    path: join(outDir, `${label}-sheet-${size}.jpg`),
    type: 'jpeg',
    quality: 72,
    fullPage: true,
  });
  await context.close();
}
await browser.close();
