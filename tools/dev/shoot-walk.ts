/**
 * Photographs a raccoon walking, frame by frame, for a stepped strip:
 * `pnpm tsx tools/dev/shoot-walk.ts <baseUrl> <outDir> <character,...> <speed,...> [view] [size] [more]`
 *
 * Ten frames across about two strides at each speed, from the dev page
 * `?walkstrip` (`apps/client/src/dev/WalkStrip.tsx`), whose clock is stepped
 * by hand so the frames are the same every run. Saved as
 * `<outDir>/<character>-<speed>-<view>-<nn>.png`. `more` is added to the page's
 * query as it is, for `held=bin-bag` or `meet=server`. The dev server must be up.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, outDir, characters, speeds = '2.2', view = 'side', size = '360x420', more = ''] =
  process.argv.slice(2);
if (base === undefined || outDir === undefined || characters === undefined) {
  console.error(
    'Usage: tsx tools/dev/shoot-walk.ts <baseUrl> <outDir> <characters> <speeds> [view] [size] [more]',
  );
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const [width = 360, height = 420] = size.split('x').map(Number);
const FRAMES = 10;
/** Seconds of walking before the first frame, so the strip is of a settled gait. */
const WARM_UP = 1.6;
/** Steps a second he takes at a speed, near enough to space ten frames over two strides. */
const cadence = (speed: number): number => (speed > 2.8 ? 2 : speed > 1.6 ? 1.5 : 1.4);

/** What the stepped dev page hangs off its window (`apps/client/src/dev/Stepper.tsx`). */
declare global {
  interface Window {
    roomateStep?: (seconds: number) => void;
  }
}

const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
  ...(existsSync(bundled) ? { executablePath: bundled } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
let failed = false;
const walks = characters
  .split(',')
  .flatMap((character) => speeds.split(',').map((speed) => ({ character, speed })));
for (const { character, speed } of walks) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?walkstrip=${character}&speed=${speed}&view=${view}&${more}&step`);
  await page.waitForFunction(
    () => {
      window.roomateStep?.(1 / 30);
      return document.body.dataset['walkReady'] === '1';
    },
    undefined,
    { timeout: 150_000, polling: 250 },
  );
  await page.evaluate((seconds) => window.roomateStep?.(seconds), WARM_UP);
  const every = Math.max(1, Math.round((2 / cadence(Number(speed)) / (FRAMES - 1)) * 30));
  for (let n = 0; n < FRAMES; n += 1) {
    if (n > 0) await page.evaluate((seconds) => window.roomateStep?.(seconds), every / 30);
    const name = `${character}-${speed}-${view}-${String(n).padStart(2, '0')}.png`;
    await page.screenshot({ path: join(outDir, name) });
  }
  console.log(
    `${character} at ${speed} m/s: ${String(FRAMES)} frames, one every ${String(every)}/30 s`,
  );
  for (const line of errors) {
    failed = true;
    console.log(`  ${line}`);
  }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
