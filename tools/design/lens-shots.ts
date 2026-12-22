/**
 * Photographs raccoons' faces on the kit's stage at two distances, so each
 * lens can be put beside his approved sheet (`docs/design/SYSTEM.md`,
 * "Lenses, raccoon by raccoon").
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 175 \
 *     pnpm tsx tools/design/lens-shots.ts http://localhost:5303 <outDir> <ids>
 *
 * Writes `<outDir>/<id>-close.png` (the creation stage, twice the pixels) and
 * `<outDir>/<id>-far.png` (a stage small enough that the head is about as
 * tall as it is at the play camera). `tools/design/lens-sheet.py` lays them
 * out beside the sheets.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { pumpFrames } from './pump.ts';

const [base, outDir, ids] = process.argv.slice(2);
if (base === undefined || outDir === undefined || ids === undefined) {
  console.error('Usage: tsx tools/design/lens-shots.ts <baseUrl> <outDir> <ids>');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const DISTANCES = [
  { name: 'close', width: 560, height: 900, scale: 2, settle: 800 },
  { name: 'far', width: 240, height: 760, scale: 1, settle: 2500 },
] as const;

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
for (const id of ids.split(',')) {
  for (const distance of DISTANCES) {
    const page = await browser.newPage({
      viewport: { width: distance.width, height: distance.height },
      deviceScaleFactor: distance.scale,
    });
    page.on('console', (message) => {
      if (message.type() === 'error') console.log(`  console: ${message.text().slice(0, 300)}`);
    });
    page.on('pageerror', (error) => console.log(`  page error: ${error.message.slice(0, 300)}`));
    await page.goto(`${base}/src/kit/gallery/index.html?view=lists&stage=${id}&bare=1&ground=day`);
    const stage = page.getByTestId('kit-stage');
    await stage.waitFor();
    const ready = await page
      .waitForFunction(
        () =>
          document.querySelector('[data-testid="kit-stage"]')?.getAttribute('data-ready') ===
          'true',
        undefined,
        { timeout: 40_000 },
      )
      .then(() => true)
      .catch(() => false);
    await pumpFrames(page);
    await page.waitForTimeout(distance.settle);
    await stage.screenshot({ path: join(outDir, `${id}-${distance.name}.png`) });
    console.log(`saved ${id}-${distance.name}.png ready=${String(ready)}`);
    await page.close();
  }
}
await browser.close();
