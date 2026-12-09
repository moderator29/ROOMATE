/**
 * The retail layer, walked and bought from in a browser.
 *
 * Not a render check: this is the loop the world directive asks for, done
 * with the keys a player would use. Out of the flat, down the stair, onto
 * Market Row, up to a counter, compare the price with two other shops, pay,
 * and come away owning the thing with the coins actually gone from the Jar.
 *
 * Three claims it has to prove, because each is something a screenshot
 * cannot:
 *
 * 1. Buying at a counter moves money and ownership together, and the amount
 *    that moves is the venue's own price — not the catalogue's.
 * 2. The same item is dearer at the corner shop than at the market, and the
 *    interface says so where the player is deciding.
 * 3. A shut shop says when it opens.
 */

import { test, expect, type Page } from '@playwright/test';
import { walkTo, where } from './helpers/walk';
import { takeWay } from './helpers/go';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: true,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

/**
 * The places and the points this walk needs, written out.
 *
 * A Playwright spec is compiled on its own and does not resolve the
 * workspace packages, so these are copied rather than imported. Every one
 * of them is covered by a unit test on the other side — the venue rules in
 * `packages/world/src/venue.test.ts`, the interiors and portals in
 * `packages/content/src/building/building.test.ts` — so if the data moves,
 * those fail first and say so in plain terms. What this file is for is the
 * part no unit test can reach: a player walking there and paying.
 */
const PLACE = {
  thirdFloor: 'mainland/riverside/market-row/block-a/number-14/f3',
  groundFloor: 'mainland/riverside/market-row/block-a/number-14/f0',
  street: 'mainland/riverside/market-row',
  grocer: 'mainland/riverside/market-row/block-d/green-crate',
} as const;

/**
 * Where the game stands a raccoon to use a counter or a way out, read off
 * the running place rather than copied here: the street is re-laid now and
 * then, and a copied point walks the raccoon to where the shop used to be.
 * `?debug=1` publishes both on the stats record, and nothing else does.
 */
async function pointOf(
  page: Page,
  kind: 'counters' | 'portals',
  id: string,
): Promise<{ x: number; z: number }> {
  const read = (): Promise<{ x: number; z: number } | null> =>
    page.evaluate(([k, key]) => window.__roomatePerf?.[k]?.[key] ?? null, [kind, id] as const);
  await expect
    .poll(read, { timeout: 10_000, message: `the place never published ${kind} ${id}` })
    .not.toBeNull();
  const point = await read();
  if (point === null) throw new Error(`no ${kind} ${id}`);
  return point;
}

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(
      JSON.stringify(PROFILE),
    )}); window.localStorage.removeItem('roomate.things.v1');`,
  );
  // `?debug=1` is what hangs the renderer's stats off the window, which is
  // how the walk knows where the raccoon is. Nothing is attached without it.
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(2200);
}

/** The place the game says it is drawing. */
async function placeOf(page: Page): Promise<string | null> {
  return page.getAttribute('[data-testid=play-screen]', 'data-place');
}

/**
 * Walk somewhere and insist on having got there.
 *
 * A walk that quietly stops short makes the next step fail with "no such
 * button", which says nothing about why. This fails where the walking went
 * wrong and names the spot it was aiming for.
 */
async function arrive(
  page: Page,
  target: { x: number; z: number },
  reach: number,
  steps: number,
  what: string,
): Promise<void> {
  const got = await walkTo(page, target, reach, steps);
  expect(
    Math.hypot(got.x - target.x, got.z - target.z),
    `never reached ${what}: stopped at ${got.x.toFixed(1)}, ${got.z.toFixed(1)}`,
  ).toBeLessThan(reach + 0.6);
}

/** Press a portal pill, and wait until the far side is on screen. */
async function take(page: Page, portalId: string, arrives: string): Promise<void> {
  await takeWay(page, portalId, 20_000);
  await expect.poll(async () => placeOf(page), { timeout: 20_000 }).toBe(arrives);
  await page.waitForTimeout(1200);
}

/** Flat, landing, stair, hall, street: the whole way out, on the keys. */
async function toTheStreet(page: Page): Promise<void> {
  await openFlat(page);
  await take(page, 'flat-out', PLACE.thirdFloor);
  await arrive(
    page,
    await pointOf(page, 'portals', 'third-stair-down'),
    0.8,
    90,
    'the stair on the third floor',
  );
  await take(page, 'third-stair-down', PLACE.groundFloor);
  await arrive(page, await pointOf(page, 'portals', 'ground-street'), 0.8, 90, 'the street door');
  await take(page, 'ground-street', PLACE.street);
}

test.describe('the shops on Market Row', () => {
  test.describe.configure({ mode: 'serial' });
  /*
   * One pixel per pixel while walking.
   *
   * These tests walk eighty metres between them, and the whole suite runs on
   * software rendering with no GPU. At the phone project's ratio of two,
   * that is four times the pixels for a picture nobody looks at, the frame
   * rate falls to a crawl and a fifteen metre walk takes minutes. The
   * founder's screenshots are taken in `venue-shots.spec.ts`, at the real
   * ratio, where nothing has to move.
   */
  test.use({ deviceScaleFactor: 1 });

  test('walk to a counter, compare the price, buy, and own it', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule.');
    test.setTimeout(540_000);

    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await toTheStreet(page);

    // The walk itself: the corner shop is the one next door, and dearest.
    const cornerShop = await pointOf(page, 'counters', 'corner-shop');
    const got = await walkTo(page, cornerShop, 1.4, 160);
    expect(
      Math.hypot(got.x - cornerShop.x, got.z - cornerShop.z),
      'the raccoon never reached the corner shop',
    ).toBeLessThan(2.4);

    const prompt = page.getByTestId('counter-prompt');
    await expect(prompt).toBeVisible({ timeout: 10_000 });
    await expect(prompt).toHaveAttribute('data-venue', 'corner-shop');
    await expect(prompt).toHaveAttribute('data-open', 'yes');
    await prompt.click();

    // A keeper, not a menu.
    await expect(page.getByTestId('counter-panel')).toBeVisible();
    await expect(page.getByTestId('keeper-line')).not.toBeEmpty();
    await expect(page.getByTestId('counter-hours')).toContainText(':');

    // Choose the first thing on the shelf and read the comparison.
    const row = page.getByTestId('counter-stock').locator('[data-testid^="stock-"]').first();
    await row.click();

    const quotes = page.locator('[data-testid^="quote-"]');
    await expect(quotes).toHaveCount(3, { timeout: 10_000 });
    const prices = await quotes.evaluateAll((nodes) =>
      nodes.map((node) => Number(node.textContent?.replace(/[^\d]/g, '') ?? '0')),
    );
    // Cheapest first, and the corner shop is not it: that is the whole
    // reason the market is worth the walk.
    expect(prices[0]).toBeLessThan(prices[2] ?? 0);
    await expect(page.getByTestId('quote-market-stalls')).toBeVisible();
    await expect(page.getByTestId('counter-saving')).toContainText('more than');

    const paying = Number(
      (await page.getByTestId('counter-buy').textContent())?.replace(/[^\d]/g, '') ?? '0',
    );
    expect(paying).toBeGreaterThan(0);

    const before = await page.evaluate(
      () =>
        (
          JSON.parse(window.localStorage.getItem('roomate.profile.v2') ?? '{}') as {
            coinsMinor?: number;
          }
        ).coinsMinor ?? 0,
    );

    await page.getByTestId('counter-buy').click();
    await page.waitForTimeout(900);

    const after = await page.evaluate(
      () =>
        (
          JSON.parse(window.localStorage.getItem('roomate.profile.v2') ?? '{}') as {
            coinsMinor?: number;
          }
        ).coinsMinor ?? 0,
    );
    const owned = await page.evaluate(
      () =>
        JSON.parse(window.localStorage.getItem('roomate.things.v1') ?? '{"items":[]}') as {
          items: { itemId: string; paidMinor: number; place: string }[];
        },
    );

    // The coins are gone, and exactly the amount on the button went.
    expect(before - after).toBe(paying * 100);
    // And the thing is owned, at the price this shop charged — not the
    // catalogue's, which is what the quotes above showed to be lower.
    expect(owned.items.length).toBe(1);
    expect(owned.items[0]?.paidMinor).toBe(paying * 100);
    expect(owned.items[0]?.place).toBe('carried');

    expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([]);
  });

  test('a shut shop says when it opens', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule.');
    test.setTimeout(540_000);
    await toTheStreet(page);
    /* Second Thread trades mornings only, and a session starts at 14:00. */
    await walkTo(page, await pointOf(page, 'counters', 'clothing-stall'), 1.4, 200);

    const prompt = page.getByTestId('counter-prompt');
    await expect(prompt).toBeVisible({ timeout: 10_000 });
    await expect(prompt).toHaveAttribute('data-open', 'no');
    // The pill carries the hour before it is even pressed.
    await expect(prompt).toContainText(/\d\d:\d\d/);

    await prompt.click();
    const shut = page.getByTestId('counter-shut');
    await expect(shut).toBeVisible();
    await expect(shut).toContainText(/\d\d:\d\d/);
    // Nothing is on sale behind a shut door.
    await expect(page.getByTestId('counter-stock')).toHaveCount(0);
  });

  test('the grocer has an inside, with the stock on its shelves', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule.');
    test.setTimeout(540_000);

    await toTheStreet(page);
    /*
     * The grocer's door is round the corner on the cross street, so the walk
     * goes along the Row to the corner first and then down to the door: a
     * straight line runs into the block between.
     */
    const grocerDoor = await pointOf(page, 'portals', 'street-grocer');
    const out = await where(page);
    await arrive(page, { x: grocerDoor.x, z: out.z }, 0.6, 120, 'the corner by the grocer');
    await arrive(page, grocerDoor, 1.5, 120, 'the grocer’s door');
    await take(page, 'street-grocer', PLACE.grocer);

    // Inside, the counter is the thing you walk up to.
    await walkTo(page, await pointOf(page, 'counters', 'grocer'), 1.2, 60);
    const prompt = page.getByTestId('counter-prompt');
    await expect(prompt).toBeVisible({ timeout: 10_000 });
    await expect(prompt).toHaveAttribute('data-venue', 'grocer');

    await prompt.click();
    await expect(page.getByTestId('counter-panel')).toBeVisible();
    await expect(
      page.getByTestId('counter-stock').locator('[data-testid^="stock-"]').first(),
    ).toBeVisible();
  });
});
