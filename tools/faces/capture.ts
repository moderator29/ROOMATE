/**
 * Captures a stepped dev page frame by frame:
 * `pnpm tsx tools/faces/capture.ts <url> <outDir> <w> <h> <seconds>`.
 * Writes `<outDir>/f00000.png` on, one per thirtieth of a second, for
 * ffmpeg. The page must offer `window.roomateStep` (`?step`).
 */

import { existsSync, mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [url, dir, w = '1280', h = '592', seconds = '30'] = process.argv.slice(2);
if (url === undefined || dir === undefined) {
  console.error('Usage: tsx tools/faces/capture.ts <url> <outDir> <w> <h> <seconds>');
  process.exit(1);
}
/** The page's clock, as the dev pages expose it. */
type Stepped = typeof globalThis & { roomateStep?: (seconds: number) => void };

mkdirSync(dir, { recursive: true });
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
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
await page.goto(url);
await page.waitForFunction(() => typeof (globalThis as Stepped).roomateStep === 'function', null, {
  timeout: 120000,
});
await page.waitForTimeout(12000);
const frames = Math.round(Number(seconds) * 30);
for (let f = 0; f < frames; f += 1) {
  await page.evaluate(() => (globalThis as Stepped).roomateStep?.(1 / 30));
  await page.screenshot({ path: `${dir}/f${String(f).padStart(5, '0')}.png`, timeout: 120000 });
  if (f % 30 === 0) console.log('frame', f);
}
await browser.close();
