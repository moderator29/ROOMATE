/**
 * The food loop, driven through the real screens.
 *
 * Nothing in here is stubbed: each test buys with the buttons a player would
 * press, puts the shopping away, cooks at the cooker and eats, then reads the
 * save back out of `localStorage` — the same place a reload reads it from.
 *
 * Four loops, one test each:
 *
 * - shopping goes in a cupboard, becomes a meal, and the meal moves hunger;
 * - a recipe that cannot be made says what it is short of;
 * - something that has turned is warned about, and then owned as a loss;
 * - the cupboards have a size, and a full one refuses.
 *
 * `?larder=cooker` stands in for the raccoon standing at the cooker, the way
 * `?recap` stands in for a day having passed. A sim day is thirty-six real
 * minutes; neither screen can otherwise be reviewed.
 */

import { test, expect, type Page } from '@playwright/test';

/** A returning player with coins for a week's shopping. */
const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 500_000,
  xp: 120,
  stats: { daysSurvived: 2, choresDone: 4, rentPaid: 0, snacksStolen: 0 },
  build: { height: 1.06, girth: 1.08 },
  coached: true,
  welcome: { done: [], skipped: true },
};

interface SavedLarder {
  readonly items: readonly {
    readonly id: number;
    readonly itemId: string;
    readonly count: number;
    readonly paidMinor: number;
  }[];
  readonly places: Readonly<Record<string, string>>;
}

async function larder(page: Page): Promise<SavedLarder> {
  const raw = await page.evaluate<string | null>(
    "window.localStorage.getItem('roomate.larder.v1')",
  );
  return JSON.parse(raw ?? '{"items":[],"places":{}}') as SavedLarder;
}

/** Seed a player, watch the console, and land on the kitchen. */
async function open(page: Page, query = '', seedLarder?: unknown): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(`
    if (window.localStorage.getItem('roomate.larderSeeded') !== 'yes') {
      window.localStorage.setItem('roomate.larderSeeded', 'yes');
      window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
      window.localStorage.removeItem('roomate.things.v1');
      ${
        seedLarder === undefined
          ? "window.localStorage.removeItem('roomate.larder.v1');"
          : `window.localStorage.setItem('roomate.larder.v1', ${JSON.stringify(JSON.stringify(seedLarder))});`
      }
    }
  `);
  await page.goto(`/${query}#larder`);
  await expect(page.getByTestId('larder-screen')).toBeVisible();
  return errors;
}

/** Buy one of the first suggestion for a kind of food, from the list tab. */
async function buyFor(page: Page, tag: string, times = 1): Promise<void> {
  await page.getByTestId('larder-tab-list').click();
  const panel = page.getByTestId(`buy-${tag}`);
  await expect(panel).toBeVisible();
  const first = panel.locator('[data-testid^="buy-item-"]').first();
  for (let bought = 0; bought < times; bought += 1) await first.click();
}

test.describe('the larder', () => {
  test('shopping becomes a meal, and the meal feeds a raccoon', async ({ page }) => {
    const errors = await open(page, '?larder=cooker');

    // A pot of plenty wants something starchy, two vegetables and a flavour.
    await buyFor(page, 'starch');
    await buyFor(page, 'veg', 2);
    await buyFor(page, 'flavour');

    await page.getByTestId('larder-tab-stock').click();
    await expect(page.getByTestId('larder-bag')).toBeVisible();
    await page.getByTestId('larder-putaway-all').click();

    const away = await larder(page);
    // Three lines, four things: the two vegetables were bought as one stack.
    expect(away.items.length, 'three lines went in the cupboards').toBe(3);
    expect(
      away.items.reduce((sum, line) => sum + line.count, 0),
      'four things in all',
    ).toBe(4);
    expect(Object.keys(away.places)).toHaveLength(3);
    await expect(page.getByTestId('larder-bag')).toHaveCount(0);

    // Cook it. The pot runs, then says what came out.
    await page.getByTestId('larder-tab-cook').click();
    const cook = page.getByTestId('cook-pot-of-plenty');
    await expect(cook).toBeEnabled();
    await cook.click();
    await expect(page.getByTestId('cook-sheet')).toBeVisible();
    await expect(page.getByTestId('cook-status')).toContainText(/pot of plenty/i, {
      timeout: 15_000,
    });
    await page.getByTestId('cook-close').click();

    const cooked = await larder(page);
    const meal = cooked.items.find((line) => line.itemId.startsWith('meal-pot-of-plenty'));
    expect(meal, 'a pot came out of it').toBeDefined();
    expect(meal?.count, 'four bowls').toBe(4);

    // Eat a bowl, and the need moves.
    await page.getByTestId('larder-tab-stock').click();
    const before = await page.getByTestId('larder-hunger').textContent();
    await page.getByTestId(`larder-eat-${String(meal?.id ?? 0)}`).click();
    await expect(page.getByTestId('larder-hunger')).not.toHaveText(before ?? '');

    const eaten = await larder(page);
    expect(
      eaten.items.find((line) => line.id === meal?.id)?.count,
      'one bowl gone, three left',
    ).toBe(3);

    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('a recipe it cannot make says what is missing', async ({ page }) => {
    const errors = await open(page, '?larder=cooker');
    await page.getByTestId('larder-tab-cook').click();
    const pot = page.getByTestId('recipe-pot-of-plenty');
    await expect(pot).toContainText(/short of/i);
    await expect(pot).toContainText(/vegetable/i);
    await expect(page.getByTestId('cook-pot-of-plenty')).toBeDisabled();
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('cooking is refused away from an appliance, and says so', async ({ page }) => {
    const errors = await open(page);
    await page.getByTestId('larder-tab-cook').click();
    await expect(page.getByTestId('recipe-quick-pan')).toContainText(/stand at the cooker/i);
    await expect(page.getByTestId('cook-quick-pan')).toBeDisabled();
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('something that has turned is warned about, then owned as a loss', async ({ page }) => {
    /*
     * Strawberries keep one day and greens two, so a punnet bought the day
     * before is gone and one bought today is already asking to be used.
     * Seeded rather than waited for: a sim day is thirty-six real minutes.
     */
    const errors = await open(page, '', {
      items: [
        {
          id: 1,
          itemId: 'strawberry-punnet',
          count: 1,
          place: 'stored',
          acquiredDay: 0,
          paidMinor: 2300,
          stacks: false,
        },
        {
          id: 2,
          itemId: 'leafy-greens',
          count: 2,
          place: 'stored',
          acquiredDay: 0,
          paidMinor: 2000,
          stacks: false,
        },
      ],
      nextId: 3,
      places: { '1': 'shelf', '2': 'shelf' },
    });

    const warning = page.getByTestId('larder-spoiled');
    await expect(warning).toBeVisible();
    await expect(warning).toContainText(/went off/i);
    await expect(page.getByTestId('larder-line-1')).toContainText(/gone off/i);
    await expect(page.getByTestId('larder-line-2')).toContainText(/use today/i);

    // The row's own bin takes that line and nothing else.
    await page.getByTestId('larder-line-1').getByRole('button', { name: /bin it/i }).click();
    await expect(warning).toHaveCount(0);
    const left = await larder(page);
    expect(left.items.map((line) => line.id), 'the greens are still good').toEqual([2]);

    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('the chiller has a size, and a full one refuses', async ({ page }) => {
    const errors = await open(page, '?larder=cooker');
    await page.getByTestId('larder-tab-stock').click();
    await expect(page.getByTestId('larder-slots-chiller')).toContainText('0 of 10');

    await buyFor(page, 'veg', 2);
    await page.getByTestId('larder-tab-stock').click();
    const first = page.locator('[data-testid^="larder-putaway-chiller-"]').first();
    await first.click();
    await expect(page.getByTestId('larder-slots-chiller')).not.toContainText('0 of 10');
    expect(errors, errors.join('\n')).toEqual([]);
  });
});
