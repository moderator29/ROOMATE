/**
 * Cook, from the flat (ACT-094 and ACT-095), in two halves that each fit one
 * turn at the renderer.
 *
 * The first: the wheel's Cook walks the raccoon to the cooker and the
 * cupboards open beside him, over the live flat, on the Larder's Cook tab.
 * Shopping from there is `flow-sound.spec.ts`'s, where no flat is drawn.
 * The second, with shopping already in: a recipe opens the cooking game over
 * it all, and walking out of that still leaves dinner and the flat.
 *
 * On the phone upright too, which is how the game is played. It used to be
 * skipped there, because an upright phone once got a card asking to be
 * turned. That card is gone.
 *
 * Stills go to `docs/screens/kitchen/`.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';
import { cookThrough } from './helpers/cookThrough.ts';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: { muted: true, quality: 'low', stickSide: 'left' },
  welcome: { done: [], skipped: true },
  coached: true,
};

const OUT = 'docs/screens/kitchen';

/** One pot of plenty's worth, already on the shelf. */
const SHOPPING = ['long-rice', 'carrot-bunch', 'mushroom-box', 'white-onion'];
const THINGS = {
  items: SHOPPING.map((itemId, i) => ({
    id: i + 1,
    itemId,
    count: 1,
    place: 'stored',
    acquiredDay: 1,
    paidMinor: 400,
    stacks: true,
  })),
  nextId: SHOPPING.length + 1,
  placements: [],
};
const LARDER = {
  places: Object.fromEntries(SHOPPING.map((_, i) => [i + 1, 'shelf'])),
  meals: [],
  nextMealId: -1,
};

async function openFlat(page: Page, stocked: boolean): Promise<void> {
  const seeds = {
    'roomate.profile.v2': PROFILE,
    ...(stocked ? { 'roomate.things.v1': THINGS, 'roomate.larder.v2': LARDER } : {}),
  };
  await page.addInitScript((saved) => {
    if (window.sessionStorage.getItem('seeded') !== null) return;
    window.sessionStorage.setItem('seeded', '1');
    window.localStorage.removeItem('roomate.larder.v2');
    for (const [key, value] of Object.entries(saved)) {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  }, seeds);
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 120_000 });
}

/** From the wheel to the cupboards, open over the flat. */
async function toTheCooker(page: Page): Promise<void> {
  await page.getByTestId('radial-centre').click();
  await page.getByTestId('radial-cook').click();
  await expect(page.getByTestId('larder-screen')).toBeVisible({ timeout: 400_000 });
  await expect(page.getByTestId('flat-screen')).toBeVisible();
  await expect(page.getByTestId('larder-tab-cook')).toHaveAttribute('aria-current', 'true');
}

function errorsOn(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test.describe.configure({ timeout: 900_000 });

test('Cook walks to the cooker and opens the recipes over the flat', async ({ page }, info) => {
  const errors = errorsOn(page);
  await openFlat(page, false);
  await toTheCooker(page);
  await expect(page.locator('[data-testid^="recipe-"]').first()).toBeVisible();
  await jpegShot(page, `${OUT}/cook-over-flat-${info.project.name}.jpg`);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a pot is cooked over the flat, and the flat is handed back', async ({ page }, info) => {
  const errors = errorsOn(page);
  await openFlat(page, true);
  await toTheCooker(page);
  const larder = page.getByTestId('larder-screen');
  await page.getByTestId('cook-pot-of-plenty').click();
  await expect(page.getByTestId('cooking-start')).toBeVisible({ timeout: 120_000 });
  await jpegShot(page, `${OUT}/cooking-${info.project.name}.jpg`);
  await cookThrough(page);

  /* A tap on the flat hands it back. */
  await page.getByTestId('sheet-scrim').click({ position: { x: 10, y: 10 } });
  await expect(larder).toBeHidden({ timeout: 10_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});
