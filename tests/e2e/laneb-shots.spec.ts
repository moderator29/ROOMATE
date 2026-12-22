/**
 * Lane B's proof: the shell screens behind "Where to", with a played week in
 * localStorage, at the five sizes in CLAUDE.md section 3.
 *
 * The profile and the week are seeded before the page loads, because a screen
 * that only looks finished when it is empty is not finished.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneB/shell';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 54_000,
  level: 3,
  xp: 320,
  owned: {
    'instant-noodles': 3,
    'good-coffee': 1,
    'house-plant': 1,
    'hall-rug': 1,
    'flat-cap': 2,
    'dark-shades': 1,
  },
  settings: {
    masterVolume: 0.9,
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: true,
    quality: 'auto',
    reducedMotion: false,
    haptics: true,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 5, choresDone: 17, rentPaid: 1, snacksStolen: 2 },
  build: { height: 1.06, girth: 1.08 },
  welcome: { done: ['hello'], skipped: true },
  coached: true,
};

const MATES = [
  { id: 'billpayer', name: 'The Bill-Payer', doing: 'Tidying' },
  { id: 'freeloader', name: 'The Freeloader', doing: 'Asleep' },
];

const GRADES = ['A', 'B', 'S', 'C', 'B'] as const;

/* One line per day, as a real week writes them: the screenshots should not
 * show the same sentence five times and read as filler. */
const LINES = [
  'The flat is still standing and so are you.',
  'Rent paid, sink empty, nobody shouted.',
  'Two chores short and the washer is full.',
  'Somebody ate the cheese. No witnesses.',
  'A quiet one. The plants were watered.',
];

const DAYS = GRADES.map((grade, i) => ({
  day: 5 - i,
  score: 88 - i * 6,
  grade,
  line: LINES[i] ?? LINES[0],
  choresDone: 4 - (i % 2),
  cleanliness: 78 - i * 4,
  balanceStart: 90_000,
  balanceEnd: 112_000,
  purseEarned: 2400,
  rentPaid: i === 0,
  daysUntilRent: 2,
  lowestNeed: 'energy',
  lowestNeedValue: 31,
  mates: MATES,
  ledger: [],
}));

/** A screen that draws a live raccoon waits for its model before the shutter. */
const LIVE = new Set(['wardrobe']);

const SCREENS = [
  ['#leaderboard', 'leaderboard-screen', 'ranks'],
  ['#friends', 'friends-screen', 'friends'],
  ['#shop', 'shop-screen', 'shop'],
  ['#inventory', 'inventory-screen', 'inventory'],
  ['#map', 'map-screen', 'map'],
  ['#events', 'events-screen', 'events'],
  ['#wardrobe', 'wardrobe-screen', 'wardrobe'],
] as const;

async function seed(page: Page): Promise<void> {
  const profile = JSON.stringify(JSON.stringify(PROFILE));
  const days = JSON.stringify(JSON.stringify(DAYS));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${profile});` +
      `window.localStorage.setItem('roomate.days.v1', ${days});`,
  );
}

test('the shell screens, with a week behind them', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors: string[] = [];
  page.on('console', (message) => {
    /*
     * The game server is not running for a screenshot pass, so the Friends
     * screen's presence check is refused. That is the failure state this
     * spec wants a picture of, not a bug in the screen.
     */
    const text = message.text();
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) {
      errors.push(text);
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await seed(page);

  for (const [hash, testId, file] of SCREENS) {
    await page.goto(`/${hash}`);
    await expect(page.getByTestId(testId)).toBeVisible();
    await page.waitForTimeout(LIVE.has(file) ? 4500 : 700);
    await page.screenshot({ path: `${OUT}/${file}-${size}.png` });
    /*
     * The screen is its own scroll container, so a full-page shot stops at
     * the fold. The panels below it are the new ones, so they get a shutter
     * of their own rather than going unreviewed.
     */
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await page.mouse.wheel(0, 1800);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${file}-lower-${size}.png` });
  }

  expect(errors).toEqual([]);
});

test('buying lands in the inventory, by way of the counter', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await seed(page);

  await page.goto('/#shop');
  await expect(page.getByTestId('shop-screen')).toBeVisible();

  // A tin of noodles: cheap enough that the seeded purse can always take it.
  await page.getByTestId('shop-buy-instant-noodles').click();
  await expect(page.getByTestId('shop-picked')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/shop-counter-${size}.png` });
  await page.getByTestId('shop-confirm').click();

  await expect(page.getByTestId('shop-flight')).toHaveCount(1);
  await expect(page.getByTestId('shop-flight')).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/shop-sold-${size}.png` });
  await page.getByTestId('shop-to-bag').click();

  // The purchase is in the inventory, and the count went up by one.
  await expect(page.getByTestId('inventory-screen')).toBeVisible();
  const tile = page.locator('[data-testid^="inventory-item-instant-noodles-"]');
  await expect(tile).toBeVisible();
  await expect(page.getByTestId('inventory-count')).toHaveText('10');

  await page.locator('[data-testid^="inventory-open-instant-noodles-"]').click();
  await expect(page.getByTestId('inventory-sheet')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/inventory-sheet-${size}.png` });
  await expect(page.getByTestId('inventory-sheet-use')).toBeVisible();
});

test('a bought cap can be put on and taken off again', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await seed(page);

  // The seeded player owns two flat caps and is wearing nothing.
  await page.goto('/#wardrobe');
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible();
  await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Nothing on your head');

  await page.getByTestId('wardrobe-wear-flat-cap').click();
  await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Flat cap');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/wardrobe-worn-${size}.png` });

  /*
   * And it is in the save file, not only on the screen. A reload cannot
   * prove it here: this spec seeds the profile before every page load, so a
   * reload would overwrite the very thing it was checking.
   */
  // Written as a source string, as the seeding is: this package compiles
  // against node types only and has no DOM in scope.
  const saved = String(await page.evaluate("window.localStorage.getItem('roomate.profile.v2')"));
  expect(saved).toContain('"outfit":{"head":"flat-cap"}');

  await page.getByTestId('wardrobe-off-head').click();
  await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Nothing on your head');
});
