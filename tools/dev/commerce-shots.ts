/**
 * Photographs the money screens as a player walks them, in one browser:
 * `pnpm tsx tools/dev/commerce-shots.ts <baseUrl> <outDir> [sizes]`
 *
 * Shop, the till, the receipt, the wardrobe with the bought thing on, the bag,
 * the Jar and its Trail. The dev server must already be up. Console errors are
 * printed, and so is what the save holds after the purchase and after a reload.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from '@playwright/test';

const [base, outDir, sizeList = '390x844'] = process.argv.slice(2);
if (base === undefined || outDir === undefined) {
  console.error('Usage: tsx tools/dev/commerce-shots.ts <baseUrl> <outDir> [sizes]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: false },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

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
  ],
});

const sizes = sizeList.split(',').map((s) => s.split('x').map(Number) as [number, number]);

for (const [w, h] of sizes) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await context.newPage();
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

  let hops = 0;
  const shot = async (name: string): Promise<void> => {
    await page.screenshot({
      path: join(outDir, `${name}-${String(w)}x${String(h)}.jpg`),
      type: 'jpeg',
      quality: 82,
    });
  };
  const open = async (route: string, wait = 2500): Promise<void> => {
    /* A new query each time: a hash change alone would keep an open sheet up. */
    hops += 1;
    await page.goto(`${base}/?hop=${String(hops)}#${route}`);
    await page.waitForTimeout(wait);
  };
  const tap = async (target: Page, testId: string): Promise<boolean> => {
    const el = target.locator(`[data-testid="${testId}"]`).first();
    if ((await el.count()) === 0) {
      console.log(`  missing: ${testId}`);
      return false;
    }
    await el.scrollIntoViewIfNeeded();
    await el.click({ timeout: 8000 }).catch(() => {
      console.log(`  could not tap: ${testId}`);
    });
    await target.waitForTimeout(900);
    return true;
  };

  await open('shop', 6000);
  await shot('01-shop');
  if (await tap(page, 'shop-buy-flat-cap')) {
    await page.waitForTimeout(2500);
    await shot('02-shop-till');
    if (await tap(page, 'shop-confirm')) await shot('03-shop-receipt');
  }
  await open('shop');
  await tap(page, 'shop-buy-instant-noodles');
  await tap(page, 'shop-confirm');
  await open('inventory', 3500);
  await shot('04-bag');
  await open('wardrobe', 6000);
  await shot('05-wardrobe');
  if (await tap(page, 'wardrobe-wear-flat-cap')) {
    await page.waitForTimeout(2500);
    await shot('06-wardrobe-worn');
  }
  for (const [name, route] of [
    ['07-jar', 'jar'],
    ['08-trail', 'trail'],
    ['09-stash', 'stash'],
    ['10-stats', 'stats'],
    ['11-profile', 'profile'],
    ['12-mileposts', 'mileposts'],
    ['13-spin', 'spin'],
  ] as const) {
    await open(route, 3500);
    await shot(name);
  }

  await page.reload();
  await page.waitForTimeout(3000);
  const held = await page.evaluate(() => ({
    things: window.localStorage.getItem('roomate.things.v1'),
    coins: (
      JSON.parse(window.localStorage.getItem('roomate.profile.v2') ?? '{}') as {
        coinsMinor?: number;
      }
    ).coinsMinor,
  }));
  console.log(`${String(w)}x${String(h)} after reload: coins ${String(held.coins)}`);
  console.log(`  things ${held.things ?? 'none'}`);
  if (errors.length > 0) console.log(`  console errors:\n  ${[...new Set(errors)].join('\n  ')}`);
  await context.close();
}
await browser.close();
