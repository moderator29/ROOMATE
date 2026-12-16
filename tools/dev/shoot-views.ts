/**
 * Photographs many framings of a dev page in one browser, so a lane can shoot
 * a set of stills without opening a browser per still (memory is shared):
 * `pnpm tsx tools/dev/shoot-views.ts <baseUrl> <outDir> <sizes> <waitMs> <name=query> ...`
 *
 * - `sizes` is a comma list such as `844x390,1180x820,1440x900`.
 * - each `name=query` is appended to `baseUrl` and saved as `<outDir>/<name>-<w>x<h>.jpg`.
 *
 * The dev server must already be up. Console errors and warnings are printed.
 * `SHOOT_STORAGE`, if set, is a JSON object of localStorage entries written
 * before each page loads (a saved profile, so the game opens straight on play).
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, outDir, sizeList = '844x390', wait = '20000', ...shots] = process.argv.slice(2);
if (base === undefined || outDir === undefined || shots.length === 0) {
  console.error(
    'Usage: tsx tools/dev/shoot-views.ts <baseUrl> <outDir> <sizes> <waitMs> <name=query> ...',
  );
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const storage = JSON.stringify(JSON.parse(process.env['SHOOT_STORAGE'] ?? '{}'));
const sizes = sizeList.split(',').map((s) => s.split('x').map(Number) as [number, number]);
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
    '--js-flags=--max-old-space-size=4096',
  ],
});
/* A fresh page per still: a heavy scene left behind in a tab is what crashes the next one. */
for (const [w, h] of sizes) {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((entries: string) => {
      for (const [key, value] of Object.entries(JSON.parse(entries) as Record<string, string>))
        window.localStorage.setItem(key, value);
    }, storage);
    const cut = shot.indexOf('=');
    const name = shot.slice(0, cut);
    const path = join(outDir, `${name}-${w}x${h}.jpg`);
    try {
      await page.goto(`${base}${shot.slice(cut + 1)}`);
      await page.waitForTimeout(Number(wait));
      await page.screenshot({ path, type: 'jpeg', quality: 85 });
      console.log('saved', path);
    } catch (error) {
      console.log('failed', path, String(error).slice(0, 120));
    }
    for (const e of [...new Set(errors)].slice(0, 4)) console.log('console:', e.slice(0, 300));
    await page.close();
  }
}
await browser.close();
