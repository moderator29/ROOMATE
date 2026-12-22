/**
 * Photographs the cast on the kit's stage, bare and facing front, so their
 * fur can be measured against the approved sheets in `docs/refs/characters/`
 * (`docs/design/SYSTEM.md`, "The cast under light").
 *
 *   flock -w 1500 /tmp/roomate-render.lock \
 *     pnpm tsx tools/design/cast-light.ts http://localhost:5303 <outDir> [ground] [ids]
 *
 * Writes `<outDir>/<id>-<ground>.png`: the stage alone, at device scale 1.
 * `tools/design/cast-light.py` then samples the patches and prints value and
 * saturation beside the sheet's.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { pumpFrames } from './pump.ts';

const [base, outDir, ground = 'day', ids = 'boss,billpayer,freeloader', settle = '2500'] =
  process.argv.slice(2);
if (base === undefined || outDir === undefined) {
  console.error('Usage: tsx tools/design/cast-light.ts <baseUrl> <outDir> [day|ink] [ids]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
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
  const page = await browser.newPage({ viewport: { width: 560, height: 900 } });
  await page.goto(
    `${base}/src/kit/gallery/index.html?view=lists&stage=${id}&bare=1&ground=${ground}`,
  );
  const stage = page.getByTestId('kit-stage');
  await stage.waitFor();
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="kit-stage"]')?.getAttribute('data-ready') === 'true',
    undefined,
    { timeout: 90_000 },
  );
  // The settle and the first shader compile, then a still frame.
  await pumpFrames(page);
  await page.waitForTimeout(Number(settle));
  await stage.screenshot({ path: join(outDir, `${id}-${ground}.png`) });
  console.log(`saved ${id}-${ground}.png`);
  await page.close();
}
await browser.close();
