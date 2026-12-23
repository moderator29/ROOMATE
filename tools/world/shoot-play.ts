/**
 * The game as a player sees it, pictured: the play screen opened the way a
 * session opens, one still a size, with nothing moved unless asked.
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 175 tools/dev/heavy.sh pnpm exec tsx \
 *     tools/world/shoot-play.ts http://localhost:5302 docs/screens/t22-world/first-frame first 390x844,360x740
 *
 * It never waits a number of seconds for a raccoon: it waits until no
 * raccoon is still arriving (`__roomatePerf.raccoonsArriving === 0`), the
 * curtain is gone, and then a count of drawn frames. Each still is
 * `<label>-<size>.jpg`; the rig's reading at that frame goes to
 * `<label>.json`, with his box on screen.
 *
 *   SHOOT_QUERY  extra query, e.g. `&at=place:larkhill-close&x=-35&z=-12&f=3.14`
 *   SHOOT_AT     `x,z,facing` to stand him somewhere after the load
 *   SHOOT_FRAMES frames to let the camera settle (default 40)
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, outDir, label = 'play', sizeList = '390x844'] = process.argv.slice(2);
if (base === undefined || outDir === undefined) {
  console.error('Usage: tsx tools/world/shoot-play.ts <baseUrl> <outDir> <label> <sizes>');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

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
  readonly frames: number;
  readonly x: number;
  readonly z: number;
  readonly raccoonsArriving: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly playerBox?: { left: number; top: number; right: number; bottom: number };
}

type Host = {
  __roomatePerf?: Perf;
  __roomatePlace?: (x: number, z: number, facing: number) => void;
};

const settle = Number(process.env['SHOOT_FRAMES'] ?? 40);
const at = process.env['SHOOT_AT']?.split(',').map(Number);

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

const rows: Record<string, unknown>[] = [];
for (const size of sizeList.split(',')) {
  const [w = 390, h = 844] = size.split('x').map(Number);
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
    hasTouch: Math.min(w, h) < 900,
    isMobile: Math.min(w, h) < 500,
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`${e.message}\n${e.stack ?? ''}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto(`${base}/?debug=1${process.env['SHOOT_QUERY'] ?? ''}#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  const seated = (): Promise<unknown> =>
    page.waitForFunction(
      () => {
        const s = (window as unknown as Host).__roomatePerf;
        return s !== undefined && s.x !== 0 && s.raccoonsArriving === 0;
      },
      undefined,
      { timeout: 150_000 },
    );
  const frames = async (count: number): Promise<void> => {
    const now = await page.evaluate(() => (window as unknown as Host).__roomatePerf?.frames ?? 0);
    await page.waitForFunction(
      (target) => ((window as unknown as Host).__roomatePerf?.frames ?? 0) >= target,
      now + count,
      { timeout: 120_000 },
    );
  };
  await seated();
  for (const veil of ['game-reveal', 'flat-curtain']) {
    await page.waitForSelector(`[data-testid="${veil}"]`, { state: 'detached', timeout: 140_000 });
  }
  if (at !== undefined && at.length >= 2) {
    await page.evaluate(
      ([x = 0, z = 0, f = 0]) => (window as unknown as Host).__roomatePlace?.(x, z, f),
      at,
    );
    await frames(6);
    await seated();
  }
  await frames(settle);
  const file = join(outDir, `${label}-${size}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
  const perf = await page.evaluate(() => {
    const s = (window as unknown as Host).__roomatePerf;
    return s === undefined
      ? null
      : {
          x: s.x,
          z: s.z,
          drawCalls: s.drawCalls,
          triangles: s.triangles,
          playerBox: s.playerBox === undefined ? null : { ...s.playerBox },
        };
  });
  rows.push({ size, file, ...perf, errors });
  console.log(JSON.stringify({ size, ...perf, errors: errors.map((e) => e.slice(0, 600)) }));
  await context.close();
}
writeFileSync(join(outDir, `${label}.json`), JSON.stringify(rows, null, 2));
await browser.close();
