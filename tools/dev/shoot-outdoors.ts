/**
 * The camera out of doors, measured: a still where he arrives, with where
 * the horizon, his ears and his feet land in it.
 *
 *   render pnpm exec tsx tools/dev/shoot-outdoors.ts http://localhost:5305 <outDir> <label> \
 *     390x844 "row|at=corner-shop&hour=12;square|at=square&hour=12"
 *
 * His height is his posed outline through the real camera
 * (`__roomateDrawnBox`). The horizon is where a level look lands, from the
 * pitch and the lens the rig drew with: half way down, less tan(pitch) over
 * twice tan(lens / 2). The stills are what the browser drew.
 *
 * A third part, `x,z,facing` in degrees, puts him there once the world is up:
 * `"door|at=corner-shop&hour=12|-18.3,18.5,270"`.
 *
 * `OUT_WALK="KeyW:20"` walks him that many frames before the still, so the
 * view can be seen settled after a walk as well as on arrival.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, outDir, label = 'shot', sizes = '390x844', shots = 'row|at=corner-shop&hour=12'] =
  process.argv.slice(2);
if (base === undefined || outDir === undefined) {
  console.error(
    'Usage: tsx tools/dev/shoot-outdoors.ts <baseUrl> <outDir> <label> <sizes> <shots>',
  );
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  settings: { muted: true, quality: 'low', reducedMotion: false, haptics: false },
  welcome: { done: [], skipped: true },
  coached: true,
};

interface Hooks {
  readonly __roomatePerf: {
    readonly frames: number;
    readonly x: number;
    readonly z: number;
    readonly facing: number;
    readonly raccoonsArriving: number;
    readonly worldStage?: string;
    readonly cameraPitch: number;
    readonly cameraFov: number;
    readonly cameraYaw: number;
    readonly cameraDistance: number;
    readonly drawCalls: number;
    readonly triangles: number;
  };
  readonly __roomatePlace: (x: number, z: number, facing: number) => void;
  readonly __roomateDrawnBox: () => {
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null;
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
const rows: unknown[] = [];
for (const size of sizes.split(',')) {
  const [w = 390, h = 844] = size.split('x').map(Number);
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    hasTouch: Math.min(w, h) < 900,
    isMobile: Math.min(w, h) < 500,
  });
  for (const shot of shots.split(';')) {
    const [name = 'shot', query = '', spot = ''] = shot.split('|');
    const page = await context.newPage();
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
    );
    await page.goto(`${base}/?debug=1&${query}#play`);
    const frames = async (count: number): Promise<void> => {
      const from = await page.evaluate(() => (window as unknown as Hooks).__roomatePerf.frames);
      await page.waitForFunction(
        (target) => (window as unknown as Hooks).__roomatePerf.frames >= target,
        from + count,
        { timeout: 120_000 },
      );
    };
    await page.waitForFunction(
      () => {
        const perf = (window as unknown as Partial<Hooks>).__roomatePerf;
        return (
          perf !== undefined &&
          perf.worldStage === 'ready' &&
          perf.raccoonsArriving === 0 &&
          (window as unknown as Partial<Hooks>).__roomateDrawnBox !== undefined &&
          (window as unknown as Hooks).__roomateDrawnBox() !== null &&
          document.querySelector('[data-testid="game-reveal"]') === null
        );
      },
      undefined,
      { timeout: 150_000, polling: 500 },
    );
    if (spot !== '') {
      const [x = 0, z = 0, facing = 0] = spot.split(',').map(Number);
      await page.evaluate(
        (to) => {
          (window as unknown as Hooks).__roomatePlace(to.x, to.z, to.facing);
        },
        { x, z, facing: (facing * Math.PI) / 180 },
      );
      await frames(4);
    }
    for (const part of (process.env['OUT_WALK'] ?? '').split(',').filter(Boolean)) {
      const [key = 'KeyW', count = '10'] = part.split(':');
      await page.keyboard.down(key);
      await frames(Number(count));
      await page.keyboard.up(key);
    }
    /* The view eases for about half a second; a slow machine's frames are long, so this is plenty. */
    await frames(12);
    const seen = await page.evaluate(() => {
      const host = window as unknown as Hooks;
      return { perf: { ...host.__roomatePerf }, box: host.__roomateDrawnBox() };
    });
    if (seen.box === null) throw new Error(`${name}: he is not drawn`);
    const { perf, box } = seen;
    const rad = Math.PI / 180;
    const share = (value: number, of: number): number => Math.round((value / of) * 1000) / 10;
    const horizon =
      50 - (Math.tan(perf.cameraPitch * rad) / (2 * Math.tan((perf.cameraFov / 2) * rad))) * 100;
    const row = {
      name,
      size,
      horizon: Math.round(horizon * 10) / 10,
      height: share(box.bottom - box.top, h),
      ears: share(box.top, h),
      feet: share(box.bottom, h),
      middle: share((box.left + box.right) / 2, w),
      looks: Math.round((((perf.cameraYaw + 180) % 360) + 360) % 360),
      faces: Math.round((((perf.facing / rad) % 360) + 360) % 360),
      at: [Math.round(perf.x * 10) / 10, Math.round(perf.z * 10) / 10],
      pitch: Math.round(perf.cameraPitch * 10) / 10,
      fov: perf.cameraFov,
      distance: Math.round(perf.cameraDistance * 100) / 100,
      draws: perf.drawCalls,
      triangles: perf.triangles,
    };
    rows.push(row);
    console.log(JSON.stringify(row));
    await page.screenshot({
      path: join(outDir, `${label}-${name}-${size}.jpg`),
      type: 'jpeg',
      quality: 84,
    });
    await page.close();
  }
  await context.close();
}
writeFileSync(join(outDir, `${label}.json`), `${JSON.stringify(rows, null, 2)}\n`);
await browser.close();
