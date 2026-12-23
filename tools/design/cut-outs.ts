/**
 * Shoots the cast's cut-outs from the kit's own stage: the same model, light
 * and standing clip as the big raccoon on every screen, on nothing.
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 175 \
 *     pnpm tsx tools/design/cut-outs.ts http://localhost:5303 <outDir> <ids>
 *
 * Writes `<outDir>/<id>.png`, 768 by 1114 with a clear background.
 * `tools/design/cut-outs.py` packs them into `apps/client/public/kit/cast/`.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { seated } from './seated.ts';

const [base, outDir, ids] = process.argv.slice(2);
if (base === undefined || outDir === undefined || ids === undefined) {
  console.error('Usage: tsx tools/design/cut-outs.ts <baseUrl> <outDir> <ids>');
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
const page = await browser.newPage({
  viewport: { width: 560, height: 900 },
  deviceScaleFactor: 2,
});
for (const id of ids.split(',')) {
  await page.goto(`${base}/src/kit/gallery/index.html?view=lists&stage=${id}&bare=1&cut=1`);
  const stage = page.getByTestId('kit-stage');
  await stage.waitFor();
  await seated(page, 'kit-stage');
  // Nothing behind him: the page's own grounds are cleared for the shot.
  await page.addStyleTag({
    content: 'html, body, body *:not(canvas) { background: transparent !important; }',
  });
  await stage.screenshot({ path: join(outDir, `${id}.png`), omitBackground: true });
  console.log(`saved ${id}.png`);
}
await browser.close();
