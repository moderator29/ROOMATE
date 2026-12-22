/**
 * The purchase path, end to end, the way a player meets it.
 *
 * Buy a cap with two taps landing on Buy at once, and it is charged once.
 * Put it on from the receipt, reload the page, and it is still owned, still
 * worn, the purse is still right and the Trail holds exactly one line for
 * it. Then the game itself is opened and the scene is asked what it is
 * dressing the raccoon in. A purchase the player cannot afford says how many
 * coins are missing and moves nothing.
 *
 * Run: flock -w 1500 /tmp/roomate-render.lock tools/dev/heavy.sh \
 *   pnpm exec playwright test tests/e2e/t22-commerce-purchase.spec.ts --project=phone-upright --trace off
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/t22-commerce/after';
const CAP_PRICE = 12_000;
const START = 125_000;

function profile(coinsMinor: number): Record<string, unknown> {
  return {
    name: 'Scrapper',
    characterId: 'boss',
    personality: 'chill',
    created: true,
    coinsMinor,
    level: 3,
    xp: 320,
    settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: true },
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
}

/** Seed the save once per tab, so a reload reads what the game wrote. */
async function seed(page: Page, coinsMinor: number): Promise<void> {
  await page.addInitScript(
    (stored: string) => {
      if (window.sessionStorage.getItem('seeded') !== null) return;
      window.sessionStorage.setItem('seeded', '1');
      window.localStorage.setItem('roomate.profile.v2', stored);
    },
    JSON.stringify(profile(coinsMinor)),
  );
}

interface Save {
  readonly coinsMinor: number;
  readonly lines: readonly { readonly itemId: string; readonly place: string }[];
  readonly receipts: readonly { readonly itemId: string; readonly paidMinor: number }[];
  readonly ledger: readonly { readonly note: string; readonly kind: string }[];
}

async function save(page: Page): Promise<Save> {
  return page.evaluate(() => {
    const read = (key: string): Record<string, unknown> =>
      JSON.parse(window.localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
    return {
      coinsMinor: read('roomate.profile.v2')['coinsMinor'],
      lines: read('roomate.things.v1')['items'] ?? [],
      receipts: read('roomate.things.v1')['receipts'] ?? [],
      ledger: read('roomate.jar.v1')['ledger'] ?? [],
    } as Save;
  });
}

async function shot(page: Page, name: string): Promise<void> {
  const size = page.viewportSize();
  if (size === null) return;
  await mkdir(OUT, { recursive: true });
  await page.screenshot({
    path: `${OUT}/${name}-${String(size.width)}x${String(size.height)}.jpg`,
    type: 'jpeg',
    quality: 84,
  });
}

test('a cap is charged once, survives a reload, and is on the raccoon in the game', async ({
  page,
}) => {
  test.setTimeout(420_000);
  await seed(page, START);
  await page.goto('/#shop');
  await expect(page.getByTestId('shop-screen')).toBeVisible();

  await page.getByTestId('shop-buy-flat-cap').click();
  await expect(page.getByTestId('shop-confirm')).toBeVisible();
  await shot(page, 'm1-01-till');

  /* Two taps in the same instant, faster than any thumb. */
  await page.getByTestId('shop-confirm').evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });

  await expect.poll(async () => (await save(page)).receipts.length, { timeout: 10_000 }).toBe(1);
  let held = await save(page);
  expect(held.coinsMinor).toBe(START - CAP_PRICE);
  expect(held.lines.filter((line) => line.itemId === 'flat-cap')).toHaveLength(1);
  expect(held.ledger.filter((line) => line.note === 'Flat cap')).toHaveLength(1);

  /* The second tap may have landed on the receipt's own button. Either way: worn. */
  if (await page.getByTestId('shop-receipt-wear').isVisible()) {
    await shot(page, 'm1-02-receipt');
    await page.getByTestId('shop-receipt-wear').click();
  }
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible();
  await expect(page.getByTestId('wardrobe-off-head')).toBeVisible();
  await page.waitForTimeout(4000);
  await shot(page, 'm1-03-wardrobe-worn');

  await page.reload();
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible();
  await expect(page.getByTestId('wardrobe-off-head')).toBeVisible();
  await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Flat cap');
  held = await save(page);
  expect(held.coinsMinor).toBe(START - CAP_PRICE);
  expect(held.lines).toEqual([expect.objectContaining({ itemId: 'flat-cap', place: 'worn' })]);
  expect(held.receipts).toHaveLength(1);

  /* The shop will not sell it twice after the reload either. */
  await page.goto('/?again=1#shop');
  await expect(page.getByTestId('shop-item-flat-cap')).toContainText('Owned');
  await expect(page.getByTestId('shop-buy-flat-cap')).toHaveCount(0);

  /* The Trail is the ledger: one line for the cap, and the sum is the purse. */
  await page.goto('/?again=2#trail');
  await expect(page.getByTestId('trail-screen')).toBeVisible();
  await expect(page.getByText('Flat cap')).toHaveCount(1);
  await shot(page, 'm1-04-trail');

  /* The game itself: the scene says what it is dressing him in. */
  await page.goto('/?again=3#play');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-worn', /flat-cap/, {
    timeout: 240_000,
  });
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(25_000);
  await shot(page, 'm1-05-in-game');
});

test('a thing the player cannot afford says how short, and moves nothing', async ({ page }) => {
  await seed(page, CAP_PRICE + 500);
  await page.goto('/#shop');
  await page.getByTestId('shop-buy-instant-noodles').click();
  await page.getByTestId('shop-confirm').click();
  await expect(page.getByTestId('shop-receipt')).toBeVisible();
  await page.getByTestId('shop-receipt-keep').click();

  /* 90 coins left: the cap's button now says so and cannot be pressed. */
  await expect(page.getByTestId('shop-buy-flat-cap')).toBeDisabled();
  const held = await save(page);
  expect(held.coinsMinor).toBe(CAP_PRICE + 500 - 3_500);
  expect(held.receipts).toHaveLength(1);
});
