/**
 * The landing's eight best moments, photographed off any address: the live
 * site, or a server of one's own. Sixteen PNGs, each view on an upright
 * phone and on a desktop, at pixel ratio 2.
 *
 *   npx tsx tools/stills/live-shots.ts <address> <folder> [--only race-drop,rent-landlord]
 *
 * Every view is an element brought to the top of the screen, and then what a
 * visitor would press. The two moments that move are stopped by the page's
 * own clock, so the picture is the same however slow the machine is. A view
 * that never comes is named at the end, and the command fails.
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { launchOptions } from '../perf/browser.ts';

const SIZES = [
  [390, 844],
  [1440, 900],
] as const;
/** A visitor at breakfast: the hero greets by the hour. */
const MORNING = new Date(2026, 11, 22, 8, 0);
const PATIENCE_MS = 60_000;

interface View {
  readonly name: string;
  /** Leaves the page on the moment, ready for the shutter. */
  readonly find: (page: Page) => Promise<void>;
}

/** Brings something to the top of the screen, or `down` pixels under it. */
async function bring(page: Page, target: string, down = 0): Promise<void> {
  const node = page.locator(target).first();
  await node.waitFor({ state: 'attached', timeout: PATIENCE_MS });
  await node.evaluate((one, by) => {
    window.scrollTo({
      top: one.getBoundingClientRect().top + window.scrollY - by,
      behavior: 'instant',
    });
  }, down);
}

/** Every picture on the screen has arrived and is decoded. */
async function pictures(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      Array.from(document.images).every((one) => {
        const box = one.getBoundingClientRect();
        const near =
          box.width > 0 &&
          box.bottom > 0 &&
          box.top < window.innerHeight &&
          box.right > 0 &&
          box.left < window.innerWidth;
        return !near || (one.complete && one.naturalWidth > 0);
      }),
    undefined,
    { timeout: PATIENCE_MS },
  );
}

const phase = (page: Page, is: string): Promise<unknown> =>
  page
    .locator(`[data-testid="site-race"][data-phase="${is}"]`)
    .waitFor({ state: 'attached', timeout: PATIENCE_MS });

const VIEWS: readonly View[] = [
  {
    /* The headline, the flat behind it, the gold key. */
    name: 'hero',
    find: async (page) => {
      await page.getByTestId('site-hero-play').waitFor({ timeout: PATIENCE_MS });
      await page.waitForTimeout(3_500);
    },
  },
  {
    /* The Freeloader's page with the stamp down, and the Landlord looking up from it. */
    name: 'file-freeloader',
    find: async (page) => {
      await bring(page, '#s-characters');
      await page.waitForTimeout(2_600);
    },
  },
  {
    /* The page with nobody on it, and the only time he is kind. */
    name: 'file-empty-page',
    find: async (page) => {
      await bring(page, '#s-characters');
      const next = page.getByTestId('site-file-next');
      while (await next.isEnabled()) {
        await next.click();
        await page.waitForTimeout(350);
      }
      await page.getByTestId('site-file-name').waitFor({ timeout: PATIENCE_MS });
      await page.mouse.move(0, 0);
      await page.waitForTimeout(2_000);
    },
  },
  {
    /* The fridge open, his name on the pot, before anybody takes it. */
    name: 'fridge',
    find: async (page) => {
      const door = page.getByTestId('site-fridge');
      await door.waitFor({ state: 'attached', timeout: PATIENCE_MS });
      /* The floor under it, and not the next section's words. */
      const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
      await bring(page, '[data-testid="site-fridge"]', height * (width < 700 ? 0.27 : 0.16));
      await door.click();
      await page.getByText('Yours', { exact: true }).waitFor({ timeout: PATIENCE_MS });
      await page.mouse.move(0, 0);
      await page.waitForTimeout(1_400);
    },
  },
  {
    /* Home with all the eggs, having hurried nothing: the slogan is the headline. */
    name: 'race-home',
    find: async (page) => {
      await bring(page, '#s-race');
      await phase(page, 'home');
      await page.waitForTimeout(2_600);
    },
  },
  {
    /* In the air: he ran, and the shopping has just left his arms. */
    name: 'race-drop',
    find: async (page) => {
      await bring(page, '#s-race');
      await phase(page, 'walk');
      const key = page.getByTestId('site-race-hurry');
      await key.focus();
      await page.keyboard.down('Space');
      await phase(page, 'run');
      const now = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(now + 500);
      /* A sixtieth at a time, so the race never skips past it. */
      for (let step = 0; step < 240; step += 1) {
        await page.clock.runFor(17);
        const down = await page.getByTestId('site-race').getAttribute('data-phase');
        if (down === 'fall') break;
      }
      await phase(page, 'fall');
      for (let step = 0; step < 24; step += 1) await page.clock.runFor(17);
    },
  },
  {
    /* The model of the city with its name signs up. */
    name: 'city-map',
    find: async (page) => {
      await bring(page, '#s-world');
      await page.waitForTimeout(4_000);
    },
  },
  {
    /* All four asked, all four under the table, and the Landlord is up. */
    name: 'rent-landlord',
    find: async (page) => {
      await bring(page, '#s-together');
      await page.waitForTimeout(1_500);
      for (const id of ['freeloader', 'boss', 'billpayer', 'bosslady']) {
        const friend = page.getByTestId(`site-rent-${id}`);
        const box = await friend.boundingBox();
        if (box === null) throw new Error(`${id} is not at the table`);
        /* On his head: they stand in front of one another. */
        await friend.click({ position: { x: box.width / 2, y: box.height * 0.16 } });
        await page.waitForTimeout(1_100);
      }
      await page.mouse.move(0, 0);
      await page.getByTestId('site-together-create').waitFor({ timeout: PATIENCE_MS });
      await page.waitForTimeout(1_800);
    },
  },
];

const [address, folder, ...rest] = process.argv.slice(2);
if (address === undefined || folder === undefined) {
  throw new Error('live-shots.ts <address> <folder> [--only name,name]');
}
const only = rest[0] === '--only' ? (rest[1] ?? '').split(',') : null;
const wanted = VIEWS.filter((view) => only === null || only.includes(view.name));
mkdirSync(folder, { recursive: true });

const home = new URL('/', address);
const own = ['localhost', '127.0.0.1'].includes(home.hostname);
const proxy = process.env['HTTPS_PROXY'] ?? '';
const browser = await chromium.launch({
  ...launchOptions(),
  ...(own || proxy === '' ? {} : { proxy: { server: proxy } }),
});
const missed: string[] = [];
for (const [width, height] of SIZES) {
  for (const view of wanted) {
    const name = `${view.name}-${String(width)}x${String(height)}`;
    /* A new visitor each time: nothing pressed before is remembered. */
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 2,
      hasTouch: width < 700,
      isMobile: width < 700,
    });
    const page = await context.newPage();
    try {
      await page.clock.install({ time: MORNING });
      await page.goto(home.href, { timeout: PATIENCE_MS });
      await page.locator('#s-final').waitFor({ state: 'attached', timeout: PATIENCE_MS });
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await view.find(page);
      await pictures(page);
      await page.screenshot({ path: join(folder, `${name}.png`) });
      console.log(`${name}.png`);
    } catch (error) {
      missed.push(name);
      console.error(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
    await context.close();
  }
}
await browser.close();
if (missed.length > 0) {
  console.error(`Not taken: ${missed.join(', ')}`);
  process.exitCode = 1;
}
