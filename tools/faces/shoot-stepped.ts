/**
 * Photographs a stepped dev page at chosen moments:
 * `pnpm tsx tools/faces/shoot-stepped.ts <url> <outPrefix> <w> <h> <seconds,seconds,...>`.
 * Writes `<outPrefix>-<seconds>.png` for each moment, so a face sheet with
 * `&talk&step` is caught mid-word at the same instants before and after a change.
 * The page must offer `window.roomateStep` (`?step`); the dev server must be up.
 */

import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [url, prefix, w = '844', h = '390', at = '2'] = process.argv.slice(2);
if (url === undefined || prefix === undefined) {
  console.error('Usage: tsx tools/faces/shoot-stepped.ts <url> <outPrefix> <w> <h> <s,s,...>');
  process.exit(1);
}
/** The page's clock, as the dev pages expose it. */
type Stepped = typeof globalThis & { roomateStep?: (seconds: number) => void };

const moments = at
  .split(',')
  .map(Number)
  .filter((s) => Number.isFinite(s) && s >= 0)
  .sort((a, b) => a - b);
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
  timeout: 120000,
});
await page.waitForTimeout(12000);
let now = 0;
for (const moment of moments) {
  const step = moment - now;
  /* A thirtieth at a time: one long step drew a frame that did not match the face's state. */
  const frames = Math.round(step * 30);
  await page.evaluate((n) => {
    for (let f = 0; f < n; f += 1) (globalThis as Stepped).roomateStep?.(1 / 30);
  }, frames);
  now = moment;
  await page.screenshot({ path: `${prefix}-${moment.toFixed(2)}.png`, timeout: 120000 });
}
await browser.close();
for (const e of errors.slice(0, 8)) console.log('console:', e.slice(0, 400));
