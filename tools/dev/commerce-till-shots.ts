/**
 * Photographs the shop and its till, in one browser:
 * `pnpm tsx tools/dev/commerce-till-shots.ts <baseUrl> <outDir> <sizes> <itemId> ...`
 *
 * For each size: the shelf, then for each item its till, and for the first
 * item the receipt after buying it. `SHOOT_OWNED` is a comma list of item ids
 * the player already owns and is wearing where they can be worn.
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
  coinsMinor: 125_000,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: false },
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
    if (window.sessionStorage.getItem('seeded') !== null) return;
    window.sessionStorage.setItem('seeded', '1');
    window.localStorage.setItem('roomate.profile.v2', profile);
  }, JSON.stringify(PROFILE));
  const shot = async (name: string): Promise<void> => {
    await page.screenshot({
      path: join(outDir, `${name}-${String(w)}x${String(h)}.jpg`),
      type: 'jpeg',
      quality: 84,
    });
  };

  /**
   * Ready to be pictured: no item picture still rendering, and no sheet or
   * card still moving. Never a count of seconds.
   */
  const settled = async (): Promise<void> => {
    /* A picture that never arrives is a fault to see, not a reason to stop. */
    await page
      .waitForFunction(
        () =>
          /* Pictures are rendered as they come near the screen: ask of those on it. */
          Array.from(document.querySelectorAll<HTMLElement>('[data-art="loading"]')).every(
            (well) => {
              const box = well.getBoundingClientRect();
              return box.bottom < 0 || box.top > window.innerHeight;
            },
          ) &&
          document
            .getAnimations()
            .every(
              (motion) =>
                motion.playState !== 'running' ||
                motion.effect?.getComputedTiming().iterations === Infinity,
            ),
        undefined,
        { timeout: 40_000 },
      )
      .catch(() => {
        console.log(`${size}: a picture on screen was still rendering after 40 s`);
      });
  };

  await page.goto(`${base}/#shop`);
  await page.locator('[data-testid="shop-screen"] [data-art="ready"]').first().waitFor({
    timeout: 90_000,
  });
  await settled();
  await shot('shop');
  /* Every other shelf, then back to the one the shop opens on. */
  for (const name of (process.env['SHOOT_TABS'] ?? 'Furniture,Home').split(',')) {
    const tab = page.getByRole('tab', { name });
    if ((await tab.count()) === 0) continue;
    await tab.click();
    await settled();
    await shot(`shop-${name.toLowerCase()}`);
  }
  await page.getByRole('tab', { name: 'All' }).click();
  await settled();

  let first = true;
  for (const item of items) {
    const card = page.locator(`[data-testid="shop-buy-${item}"]`);
    await card.scrollIntoViewIfNeeded({ timeout: 20_000 });
    await card.click();
    await page.locator('[data-testid="shop-confirm"]').waitFor({ timeout: 20_000 });
    await settled();
    await shot(`till-${item}`);
    if (first) {
      first = false;
      await page.locator('[data-testid="shop-confirm"]').click();
      await page.locator('[data-testid="shop-receipt"]').waitFor({ timeout: 20_000 });
      await settled();
      await shot(`receipt-${item}`);
      await page.locator('[data-testid="shop-receipt-keep"]').click();
    } else {
      await page.locator('[data-testid="shop-confirm-keep"]').click();
    }
    await page
      .locator('[data-testid="shop-confirm"]')
      .waitFor({ state: 'detached', timeout: 20_000 });
  }
  if (errors.length > 0)
    console.log(`${size} console errors:\n  ${[...new Set(errors)].join('\n  ')}`);
  await page.close();
}
await browser.close();
