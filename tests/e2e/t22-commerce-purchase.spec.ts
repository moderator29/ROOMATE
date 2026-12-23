/**
 * The purchase path, end to end, the way a player meets it.
 *
 * Buy a basket with two taps landing on Buy at once, and it is charged once.
 * Reload the page, and it is still owned, the purse is still right and the
 * Trail holds exactly one line for it. A cap the player already owns is put
 * on in the wardrobe, survives a reload, and the game itself is asked what
 * it is dressing the raccoon in. A purchase the player cannot afford says
 * how many coins are missing and moves nothing. Nothing worn is on the
 * shelf: no worn thing has a fitted model yet.
 *
 * Run: render pnpm exec playwright test tests/e2e/t22-commerce-purchase.spec.ts --project=phone-upright --trace off
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/t22-commerce/after';
const BASKET_PRICE = 12_000;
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

/** A cap bought before caps were taken off the shelf: owned, in the bag. */
const OWNED_CAP = {
  items: [
    {
      id: 1,
      itemId: 'flat-cap',
      count: 1,
      place: 'carried',
      acquiredDay: 1,
      paidMinor: 12_000,
      stacks: false,
    },
  ],
  nextId: 2,
  placements: [],
  receipts: [],
};

/** Seed the save once per tab, so a reload reads what the game wrote. */
async function seed(page: Page, coinsMinor: number): Promise<void> {
  await page.addInitScript(
    ([stored, things]) => {
      if (window.sessionStorage.getItem('seeded') !== null) return;
      window.sessionStorage.setItem('seeded', '1');
      window.localStorage.setItem('roomate.profile.v2', stored ?? '');
      window.localStorage.setItem('roomate.things.v1', things ?? '');
    },
    [JSON.stringify(profile(coinsMinor)), JSON.stringify(OWNED_CAP)],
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
    scale: 'css',
  });
}

test('a basket is charged once and survives a reload; an owned cap is worn in the game', async ({
  page,
}) => {
  test.setTimeout(420_000);
  await seed(page, START);
  await page.goto('/#shop');
  await expect(page.getByTestId('shop-screen')).toBeVisible({ timeout: 30_000 });

  /* It opens on Food. Nothing worn has a fitted model, so nothing worn is on any shelf. */
  await expect(page.getByTestId('shop-item-instant-noodles')).toBeVisible();
  await page.getByRole('tab', { name: 'For the flat' }).click();
  await expect(page.getByTestId('shop-item-laundry-basket')).toBeVisible();
  await expect(page.getByTestId('shop-item-flat-cap')).toHaveCount(0);
  /* Nor a lamp that is a faceted cone: withdrawn until its model is raised. */
  await expect(page.getByTestId('shop-item-desk-lamp')).toHaveCount(0);

  await page.getByTestId('shop-buy-laundry-basket').click();
  await expect(page.getByTestId('shop-confirm')).toBeVisible();

  /* Two taps in the same instant, faster than any thumb. */
  await page.getByTestId('shop-confirm').evaluate((button: HTMLElement) => {
    button.click();
    button.click();
  });

  await expect.poll(async () => (await save(page)).receipts.length, { timeout: 10_000 }).toBe(1);
  let held = await save(page);
  expect(held.coinsMinor).toBe(START - BASKET_PRICE);
  expect(held.lines.filter((line) => line.itemId === 'laundry-basket')).toHaveLength(1);
  expect(held.ledger.filter((line) => line.note === 'Laundry basket')).toHaveLength(1);
  /* On the screen: the purse has counted down, and the basket wants a spot. */
  await expect(page.getByTestId('shop-purse')).toHaveText('1,130');
  await expect(page.getByTestId('shop-receipt-place')).toBeVisible();
  await expect(page.getByTestId('shop-flight')).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId('shop-screen')).toBeVisible();
  await page.getByRole('tab', { name: 'For the flat' }).click();
  await expect(page.getByTestId('shop-buy-laundry-basket')).toHaveAccessibleName(/Owned/);
  held = await save(page);
  expect(held.coinsMinor).toBe(START - BASKET_PRICE);
  expect(held.receipts).toHaveLength(1);

  /* The Trail is the ledger: one line for the basket, at a real hour. */
  await page.goto('/?again=1#trail');
  await expect(page.getByTestId('trail-screen')).toBeVisible();
  await expect(page.getByText('Laundry basket')).toHaveCount(1);
  await expect(page.getByTestId('trail-screen')).not.toContainText('00:00');
  await shot(page, 'm2-trail');

  /* The cap he already owns: on in the wardrobe, still on after a reload. */
  await page.goto('/?again=2#wardrobe');
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible();
  await page.getByTestId('wardrobe-wear-flat-cap').click();
  await expect(page.getByTestId('wardrobe-off-head')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Flat cap');
  held = await save(page);
  expect(held.lines).toContainEqual(expect.objectContaining({ itemId: 'flat-cap', place: 'worn' }));

  /* The game itself: the scene says what it is dressing him in. */
  await page.goto('/?again=3#play');
  await expect(page.getByTestId('play-screen')).toHaveAttribute('data-worn', /flat-cap/, {
    timeout: 240_000,
  });
});

test('a thing the player cannot afford says how short, and moves nothing', async ({ page }) => {
  await seed(page, 10_000);
  await page.goto('/#shop');
  await page.getByRole('tab', { name: 'For the flat' }).click();
  await page.getByTestId('shop-buy-laundry-basket').click();
  await expect(page.getByTestId('shop-confirm')).toHaveText('Need 20 more');
  await expect(page.getByTestId('shop-confirm')).toBeDisabled();
  await expect(page.getByTestId('shop-buy-laundry-basket')).toContainText('20 short');
  const held = await save(page);
  expect(held.coinsMinor).toBe(10_000);
  expect(held.receipts).toHaveLength(0);
});

/**
 * Every box from a thing up to the page that has been scrolled sideways, and
 * every box above the shop that has been scrolled at all. The shelf scrolls
 * down by design, and only down; nothing above it scrolls.
 */
async function moved(page: Page, testId: string): Promise<readonly string[]> {
  return page.evaluate((id) => {
    const found: string[] = [];
    const shop = document.querySelector('[data-testid="shop-screen"]');
    let box: Element | null = document.querySelector(`[data-testid="${id}"]`);
    for (; box !== null; box = box.parentElement) {
      const above = shop !== null && box !== shop && box.contains(shop);
      if (box.scrollLeft !== 0 || (above && box.scrollTop !== 0)) {
        found.push(
          `${box.tagName}.${box.className} ${String(box.scrollLeft)},${String(box.scrollTop)}`,
        );
      }
    }
    return found;
  }, testId);
}

for (const [width, height] of [
  [390, 844],
  [844, 390],
] as const) {
  test(`the shop holds still through a pick and a purchase at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await seed(page, START);
    await page.goto('/#shop');
    await expect(page.getByTestId('shop-screen')).toBeVisible({ timeout: 30_000 });
    expect(await moved(page, 'shop-screen')).toEqual([]);

    /* Each tab in turn: picking one moves the focus to it. */
    const tabs = page.getByRole('tab');
    const count = await tabs.count();
    for (let index = 0; index < count; index += 1) {
      await tabs.nth(index).click();
      expect(await moved(page, 'shop-screen'), `tab ${String(index)}`).toEqual([]);
    }

    await page.getByRole('tab', { name: 'For the flat' }).click();
    await page.getByTestId('shop-buy-laundry-basket').click();
    await expect(page.getByTestId('shop-confirm')).toBeVisible();
    await page.getByTestId('shop-confirm').focus();
    expect(await moved(page, 'shop-confirm')).toEqual([]);
    expect(await moved(page, 'shop-screen')).toEqual([]);

    await page.getByTestId('shop-confirm').click();
    await expect(page.getByTestId('shop-receipt-place')).toBeVisible();
    await page.getByTestId('shop-receipt-place').focus();
    expect(await moved(page, 'shop-receipt-place')).toEqual([]);
    expect(await moved(page, 'shop-screen')).toEqual([]);
  });
}
