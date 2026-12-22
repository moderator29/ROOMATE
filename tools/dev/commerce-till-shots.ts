/**
 * Photographs the shop's till for a few wearables, with the model loaded:
 * `pnpm tsx tools/dev/commerce-till-shots.ts <baseUrl> <outDir> <sizes> <itemId> ...`
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [base, outDir, sizeList = '390x844', ...items] = process.argv.slice(2);
if (base === undefined || outDir === undefined || items.length === 0) {
  console.error(
    'Usage: tsx tools/dev/commerce-till-shots.ts <baseUrl> <outDir> <sizes> <itemId> ...',
  );
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const PROFILE = {
  name: 'Scrapper',
  characterId: process.env['SHOOT_CHARACTER'] ?? 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 325_000,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: true },
  build: { height: 1, girth: 1 },
  welcome: { done: [], skipped: true },
};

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

for (const size of sizeList.split(',')) {
  const [w = 390, h = 844] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_CONNECTION_REFUSED')) errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((profile: string) => {
    window.localStorage.setItem('roomate.profile.v2', profile);
  }, JSON.stringify(PROFILE));
  let hop = 0;
  for (const item of items) {
    hop += 1;
    await page.goto(`${base}/?hop=${String(hop)}#shop`);
    const buy = page.locator(`[data-testid="shop-buy-${item}"]`);
    await buy.scrollIntoViewIfNeeded({ timeout: 20_000 });
    await buy.click();
    await page
      .locator('[data-testid="shop-try-on"][data-ready="yes"]')
      .waitFor({ timeout: 60_000 })
      .catch(() => {
        console.log(`  ${item}: the model never reported ready`);
      });
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: join(outDir, `till-${item}-${String(w)}x${String(h)}.jpg`),
      type: 'jpeg',
      quality: 84,
    });
  }
  if (errors.length > 0)
    console.log(`${size} console errors:\n  ${[...new Set(errors)].join('\n  ')}`);
  await page.close();
}
await browser.close();
