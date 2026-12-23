/**
 * What a Leafy Modern lane costs to draw, read from the homes harness:
 * `pnpm exec tsx tools/world/measure-lane.ts <baseUrl> [lane] [tier] [life on|off] [views]`.
 *
 * Opens `/homes.html` at an upright phone's size for three framings (from
 * the pavement, at one home, from above) and prints the renderer's own
 * counts for each (`world/preview/Measure.tsx`). Run it under the render
 * lock; the dev server must be up. No frame rate: there is no GPU here.
 */

import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base, lane = 'fern-close', tier = 'mid', life = 'on', only] = process.argv.slice(2);
if (base === undefined) {
  console.error('Usage: tsx tools/world/measure-lane.ts <baseUrl> [lane] [tier]');
  process.exit(1);
}
const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
  ...(existsSync(bundled) ? { executablePath: bundled } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--js-flags=--max-old-space-size=4096',
  ],
});
for (const view of only === undefined ? ['street', 'glasshouse', 'above'] : only.split(',')) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(
    `${base}/homes.html?lane=${lane}&view=${view}&hour=11&still=1&tier=${tier}${life === 'off' ? '&life=off' : ''}`,
  );
  await page.waitForTimeout(12_000);
  const cost = await page.evaluate(() =>
    JSON.stringify((window as { __homesCost?: unknown }).__homesCost ?? null),
  );
  console.log(lane, tier, `life ${life}`, view, cost);
  if (view === 'street') {
    const parts = await page.evaluate(() =>
      JSON.stringify((window as { __homesParts?: () => unknown }).__homesParts?.() ?? null),
    );
    console.log(lane, tier, 'held by part', parts);
  }
  await page.close();
}
await browser.close();
