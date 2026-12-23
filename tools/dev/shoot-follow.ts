/**
 * Films him walking with his thumb on the stick, the camera untouched: the
 * game's own stick is pressed and steered the way a player steers, one frame
 * drawn in every few, and the frames are kept for a strip or a moving picture.
 *
 *   flock /tmp/roomate-render.lock timeout 170 pnpm exec tsx tools/dev/shoot-follow.ts \
 *     http://localhost:5371 <outDir> <name> "1.3,2.6,90 3.6,2 5.2,3.2" 390x844
 *
 * The first place is where he is put (x, z, the way he faces in degrees); the
 * rest are run to in turn, or walked to where a `w` follows (`6.2,3w`). `FOLLOW_QUERY` adds to the page's query, and
 * `FOLLOW_EVERY` is how many sixtieths of a second there are between pictures.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { FLAT_3B, INTERIORS } from '../../packages/content/src/index.ts';
import { findPath, navGridFor } from '../../packages/sim/src/index.ts';
import { aheadOn } from '../../apps/client/src/scene/camera/aheadOn.ts';

const [base, outDir, name, route, size = '390x844'] = process.argv.slice(2);
if (base === undefined || outDir === undefined || name === undefined || route === undefined) {
  console.error('Usage: tsx tools/dev/shoot-follow.ts <baseUrl> <outDir> <name> <route> [size]');
  process.exit(1);
}
const dir = join(outDir, name);
mkdirSync(dir, { recursive: true });
const [width = 390, height = 844] = size.split('x').map(Number);
const spots = route.split(' ');
const asked = spots.map((spot) => spot.replace('w', '').split(',').map(Number));
/** A place written `6.2,3w` is walked to; to the others he runs. */
const walks = spots.slice(1).map((spot) => spot.endsWith('w'));
/** The interior he is in (`FOLLOW_IN`), whose own paths he walks between the places; none out of doors. */
const inside = process.env['FOLLOW_IN'] ?? FLAT_3B.id;
const home = Object.values(INTERIORS).find(({ id }) => id === inside);
const legs = asked.slice(1).map((spot, i) => {
  const [x = 0, z = 0] = spot;
  const from = { x: asked[i]?.[0] ?? 0, z: asked[i]?.[1] ?? 0 };
  const path = home === undefined ? [] : findPath(navGridFor(home), from, { x, z });
  return [from, ...path, { x, z }];
});
/** Seconds he stands where he stops. */
const rest = Number(process.env['FOLLOW_REST'] ?? 0.6);
const every = Number(process.env['FOLLOW_EVERY'] ?? 12);
const most = Number(process.env['FOLLOW_MOST'] ?? 120);

const PROFILE = {
  name: 'Maple',
  characterId: process.env['FOLLOW_AS'] ?? 'boss',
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

interface Perf {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Where he is drawn. */
  readonly bodyX: number;
  readonly bodyZ: number;
  readonly cameraYaw: number;
  readonly cameraArm: number;
  readonly cameraAt: { x: number; y: number; z: number };
  readonly raccoonsArriving: number;
  readonly playerBox: { left: number; top: number; right: number; bottom: number };
}
type Host = {
  __roomatePerf: Perf;
  __roomatePlace?: (x: number, z: number, facing: number) => void;
  __roomateStep?: (frames: number, seconds: number) => void;
};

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
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  hasTouch: true,
  isMobile: Math.min(width, height) < 500,
});
const page = await context.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
await page.addInitScript(
  `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
);
await page.goto(`${base}/?debug=1${process.env['FOLLOW_QUERY'] ?? ''}#play`);
await page.waitForFunction(
  () => {
    const s = (window as unknown as Partial<Host>).__roomatePerf;
    return s !== undefined && s.x !== 0 && s.raccoonsArriving === 0;
  },
  undefined,
  { timeout: 150_000 },
);
await page.waitForSelector('[data-testid="game-reveal"]', { state: 'detached', timeout: 60_000 });
await page.waitForTimeout(Number(process.env['FOLLOW_SETTLE'] ?? 1500));

const read = (): Promise<Perf> =>
  page.evaluate(() => {
    const now = (window as unknown as Host).__roomatePerf;
    return { ...now, cameraAt: { ...now.cameraAt }, playerBox: { ...now.playerBox } };
  });
const step = (frames: number): Promise<void> =>
  page.evaluate((n) => (window as unknown as Host).__roomateStep?.(n, 1 / 60), frames);

const [x0 = 0, z0 = 0, facing0 = 0] = asked[0] ?? [];
const kept: Record<string, unknown>[] = [];
let shot = 0;
/** Him and the lens every fifteenth of a second, between the pictures too. */
const trace: string[] = [];
const picture = async (): Promise<void> => {
  const now = await read();
  await page.screenshot({
    path: join(dir, `${String(shot).padStart(3, '0')}.jpg`),
    type: 'jpeg',
    quality: 70,
  });
  const { x, z, facing, cameraYaw, cameraArm, cameraAt, playerBox } = now;
  kept.push({ shot, x, z, facing, cameraYaw, cameraArm, cameraAt, playerBox });
  shot += 1;
};
if (asked[0]?.length === 3) {
  /* By way of somewhere else, so the lens is set down behind him as at any arrival. */
  for (const away of [4, 0]) {
    await page.evaluate(
      ([x, z, f]) =>
        (window as unknown as Host).__roomatePlace?.(x ?? 0, z ?? 0, ((f ?? 0) * Math.PI) / 180),
      [x0 + away, z0, facing0],
    );
    await step(1);
  }
}
await step(30);
await picture();

/* A thumb on the glass, held down the whole way and steered like a person: for a point a little ahead on his way. */
const thumb = { x: width * 0.22, y: height * 0.8 };
let aim: number | null = null;
let ticks = 0;
/** The bearing the game reads the thumb against, and where the thumb was when it took it. */
let basis = 0;
let held = 0;
let down = false;
const wrap = (d: number): number => ((((d + 180) % 360) + 360) % 360) - 180;
const push = async (on: boolean): Promise<void> => {
  if (on === down) return;
  down = on;
  await page.mouse.move(thumb.x, thumb.y);
  await (on ? page.mouse.down() : page.mouse.up());
  if (on) aim = null;
};
const LOOK_AHEAD = 0.55;
/** How far the thumb goes from the middle of the stick, in pixels. */
const RUN_PUSH = 48;
const WALK_PUSH = 26;
for (const [index, leg] of legs.entries()) {
  const reach = walks[index] === true ? WALK_PUSH : RUN_PUSH;
  let stuck = 0;
  let last = Number.POSITIVE_INFINITY;
  const end = leg.at(-1) ?? { x: 0, z: 0 };
  while (shot < most) {
    const now = await read();
    const left = Math.hypot(end.x - now.x, end.z - now.z);
    if (left < 0.28) break;
    stuck = Math.abs(left - last) < 0.02 ? stuck + 1 : 0;
    last = left;
    if (stuck > 14) {
      console.log(`stuck at ${now.x.toFixed(2)},${now.z.toFixed(2)}`);
      break;
    }
    trace.push(
      `${String(shot)} ${[now.x, now.z, now.cameraAt.x, now.cameraAt.z, now.cameraAt.y, now.cameraArm, now.bodyX, now.bodyZ, now.facing].map((n) => n.toFixed(2)).join(' ')}`,
    );
    const to = aheadOn(leg, now, LOOK_AHEAD);
    const wanted = (Math.atan2(to.x - now.x, to.z - now.z) * 180) / Math.PI;
    /*
     * Up the glass is away from the lens, read once and kept while the thumb
     * stays about there: the game's own rule (`HeldBasis`, `useInput.ts`).
     */
    if (aim === null || Math.abs(wrap(wanted - basis - held)) > 34) {
      basis = now.cameraYaw;
      held = wrap(wanted - basis);
    }
    aim = wrap(wanted - basis);
    const a = (aim * Math.PI) / 180;
    await push(true);
    await page.mouse.move(thumb.x + Math.sin(a) * reach, thumb.y + Math.cos(a) * reach);
    await step(4);
    ticks += 4;
    if (ticks % every === 0) await picture();
  }
  /* He stops and looks at what he came to. */
  await push(false);
  for (let t = 0; t < rest * 60 && shot < most; t += 4) {
    await step(4);
    ticks += 4;
    if (ticks % every === 0) await picture();
  }
}
writeFileSync(join(dir, 'log.json'), JSON.stringify({ kept, trace, errors }, null, 1));
console.log(
  `${name}: ${String(shot)} pictures, ${String(errors.length)} errors`,
  errors.slice(0, 3),
);
await browser.close();
