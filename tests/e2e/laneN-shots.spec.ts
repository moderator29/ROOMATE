/**
 * Proof shots of the kitchen, at the five sizes from CLAUDE.md section 3.
 *
 * The kitchen is seeded rather than shopped for, so every size shoots the
 * same shelf: a stocked cupboard, one thing on the turn, one thing gone, and
 * a pot in the chiller. Two sim days have passed in the save, which cannot
 * be waited for — a sim day is thirty-six real minutes.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneN';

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

/**
 * A kitchen mid-week: a pot made, greens on the turn, strawberries gone.
 *
 * Seeded as two saves, because that is how the kitchen is really kept: the
 * groceries are the bag's own lines put away, and the kitchen's save holds
 * which cupboard each is in — plus the pot, which the bag cannot yet mint
 * and which therefore carries a negative line id.
 */
const THINGS = {
  items: [
    {
      id: 1,
      itemId: 'long-rice',
      count: 1,
      place: 'stored',
      acquiredDay: 1,
      paidMinor: 4500,
      stacks: false,
    },
    {
      id: 2,
      itemId: 'garlic-bulb',
      count: 1,
      place: 'stored',
      acquiredDay: 1,
      paidMinor: 500,
      stacks: false,
    },
    {
      id: 3,
      itemId: 'dried-beans',
      count: 2,
      place: 'stored',
      acquiredDay: 1,
      paidMinor: 5600,
      stacks: false,
    },
    {
      id: 4,
      itemId: 'cooking-oil',
      count: 1,
      place: 'stored',
      acquiredDay: 1,
      paidMinor: 3400,
      stacks: false,
    },
    {
      id: 5,
      itemId: 'leafy-greens',
      count: 2,
      place: 'stored',
      acquiredDay: 0,
      paidMinor: 2000,
      stacks: false,
    },
    {
      id: 6,
      itemId: 'red-tomato',
      count: 3,
      place: 'stored',
      acquiredDay: 1,
      paidMinor: 2700,
      stacks: false,
    },
    {
      id: 7,
      itemId: 'strawberry-punnet',
      count: 1,
      place: 'stored',
      acquiredDay: 0,
      paidMinor: 2300,
      stacks: false,
    },
  ],
  nextId: 8,
  placements: [],
};

const KITCHEN = {
  places: {
    '1': 'shelf',
    '2': 'shelf',
    '3': 'shelf',
    '4': 'shelf',
    '5': 'chiller',
    '6': 'chiller',
    '7': 'shelf',
    '-1': 'chiller',
  },
  meals: [
    {
      id: -1,
      itemId: 'meal-pot-of-plenty-fine',
      count: 3,
      place: 'stored',
      acquiredDay: 1,
      paidMinor: 6800,
      stacks: false,
    },
  ],
  nextMealId: -2,
};

async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(`
    window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
    window.localStorage.setItem('roomate.larder.v2', ${JSON.stringify(JSON.stringify(KITCHEN))});
    window.localStorage.setItem('roomate.things.v1', ${JSON.stringify(JSON.stringify(THINGS))});
  `);
  await page.goto('/?larder=cooker#larder');
  await expect(page.getByTestId('larder-screen')).toBeVisible();
  return errors;
}

test('the kitchen, at every size', async ({ page }, info) => {
  const size = info.project.name;
  const errors = await open(page);

  await expect(page.getByTestId('larder-place-shelf')).toBeVisible();
  await page.screenshot({ path: `${OUT}/stock-${size}.png`, fullPage: true });

  await page.getByTestId('larder-tab-cook').click();
  await expect(page.getByTestId('recipe-pot-of-plenty')).toBeVisible();
  await page.screenshot({ path: `${OUT}/cook-${size}.png`, fullPage: true });

  await page.getByTestId('cook-pot-of-plenty').click();
  await expect(page.getByTestId('cook-sheet')).toBeVisible();
  await page.screenshot({ path: `${OUT}/cooking-${size}.png` });
  await expect(page.getByTestId('cook-status')).toContainText(/pot of plenty/i, {
    timeout: 15_000,
  });
  await page.screenshot({ path: `${OUT}/cooked-${size}.png` });
  await page.getByTestId('cook-close').click();

  await page.getByTestId('larder-tab-list').click();
  await page.screenshot({ path: `${OUT}/list-${size}.png`, fullPage: true });

  expect(errors, errors.join('\n')).toEqual([]);
});
