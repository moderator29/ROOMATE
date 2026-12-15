/**
 * Photographs a stepped dev page at chosen moments:
 * `pnpm tsx tools/faces/steps.ts <url> <outPrefix> <w> <h> <t1,t2,...>`.
 * The page must offer `window.roomateStep` (`?step` on the clip sheet), so
 * each still is the same frame every run. Writes `<outPrefix>-<t>.png`.
 */

import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [url, prefix, w = '1280', h = '592', at = '0'] = process.argv.slice(2);
if (url === undefined || prefix === undefined) {
  console.error('Usage: tsx tools/faces/steps.ts <url> <outPrefix> <w> <h> <t1,t2,...>');
  process.exit(1);
}
/** The clip sheet's clock, as the page exposes it. */
type Stepped = typeof globalThis & { roomateStep?: (seconds: number) => void };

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
const errors: string[] = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
await page.waitForFunction(() => typeof (globalThis as Stepped).roomateStep === 'function', null, {
  timeout: 60000,
});
/* Let the models load and the rigs seat themselves before the clock starts. */
await page.waitForTimeout(6000);
await page.evaluate(() => (globalThis as Stepped).roomateStep?.(1 / 30));
await page.waitForTimeout(3000);
let now = 0;
for (const t of at.split(',').map(Number)) {
  const ahead = t - now;
  if (ahead > 0) await page.evaluate((s) => (globalThis as Stepped).roomateStep?.(s), ahead);
  now = Math.max(now, t);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${prefix}-${t.toFixed(2)}.png` });
}
await browser.close();
for (const e of errors.slice(0, 8)) console.log('console:', e.slice(0, 400));
