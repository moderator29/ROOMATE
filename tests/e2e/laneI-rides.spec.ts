/**
 * Lane I's proof, part one: a ride you can hail, pay for, and land from.
 *
 * The rule under test is the one that matters: the fare on the quote the
 * player agreed to is the amount the Jar loses. It is checked by reading the
 * number off the screen before anything is agreed and the balance off the
 * coin chip afterwards — not by asking the simulation, which is already
 * tested in `packages/sim/src/transit`.
 *
 * Also here: the refusal when the coins are not there, and walking, which is
 * free and is never refused.
 */

import { test, expect, type Page } from '@playwright/test';
import { SCREEN_SIZES } from '../../playwright.config.ts';

const OUT = 'docs/screens/laneI';

/** A purse with this much in it, before the page's own scripts run. */
async function withCoins(page: Page, coinsWhole: number): Promise<void> {
  await page.addInitScript((coins: number) => {
    window.localStorage.setItem(
      'roomate.profile.v2',
      JSON.stringify({
        name: 'tester',
        handle: 'tester',
        created: true,
        coinsMinor: coins * 100,
        characterId: 'boss',
      }),
    );
  }, coinsWhole);
}

function watch(page: Page, errors: string[]): void {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
}

/** The number on a fare chip, as a whole number of Coins. */
async function fareOn(page: Page, testId: string): Promise<number> {
  const text = (await page.getByTestId(testId).innerText()).replace(/[^0-9]/g, '');
  return Number(text);
}

/** What the purse holds, read from the same store the coin chip draws. */
async function purse(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    if (raw === null) return 0;
    const parsed: unknown = JSON.parse(raw);
    const held =
      typeof parsed === 'object' && parsed !== null && 'coinsMinor' in parsed
        ? parsed.coinsMinor
        : 0;
    return typeof held === 'number' ? held : 0;
  });
}

test('a Flag is quoted, agreed, paid and arrived at', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  watch(page, errors);
  await withCoins(page, 500);

  await page.goto('/#kerb');
  await expect(page.getByTestId('kerb-screen')).toBeVisible();
  await page.getByTestId('kerb-to-hall-steps').click();

  const quoted = await fareOn(page, 'kerb-fare-flag');
  expect(quoted).toBeGreaterThan(0);

  await page.getByTestId('kerb-way-flag').click();
  await expect(page.getByTestId('kerb-sheet')).toBeVisible();
  // The sheet says the same number the row did: one quote, not two.
  expect(await fareOn(page, 'kerb-quote-fare')).toBe(quoted);
  await expect(page.getByTestId('kerb-quote-after')).toBeVisible();

  const before = await purse(page);
  await page.getByTestId('kerb-agree').click();

  // The wait is honest: the car is not there the instant it is hailed.
  await expect(page.getByTestId('kerb-waiting')).toBeVisible();
  expect(await purse(page)).toBe(before);

  await page.getByTestId('kerb-board').click({ timeout: 60_000 });
  // Paid on getting in, and exactly what was agreed.
  await expect
    .poll(async () => before - (await purse(page)), { timeout: 10_000 })
    .toBe(quoted * 100);

  // A ride is two seconds at the most: on a slow machine it may be over before the skip is pressed.
  await expect(page.getByTestId('kerb-skip').or(page.getByTestId('kerb-arrived'))).toBeVisible();
  await page
    .getByTestId('kerb-skip')
    .click({ timeout: 2_000 })
    .catch(() => undefined);
  await expect(page.getByTestId('kerb-arrived')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('kerb-stay').click();

  // Somewhere real: the kerb the player stands at has changed.
  await expect(page.getByTestId('kerb-here')).toContainText('Hall Steps');
  expect(errors).toEqual([]);
});

test('the Loop is cheaper than a Flag and shows its timetable', async ({ page }) => {
  const errors: string[] = [];
  watch(page, errors);
  await withCoins(page, 500);

  await page.goto('/#kerb');
  await page.getByTestId('kerb-to-hall-steps').click();

  const flag = await fareOn(page, 'kerb-fare-flag');
  const loop = await fareOn(page, 'kerb-fare-loop');
  expect(loop).toBeLessThan(flag);
  await expect(page.getByTestId('kerb-timetable')).toBeVisible();
  // Three readable departures, as clock times.
  await expect(page.getByTestId('kerb-timetable')).toContainText(/\d\d:\d\d/);
  expect(errors).toEqual([]);
});

test('a fare nobody can afford is refused, and walking still is not', async ({ page }) => {
  const errors: string[] = [];
  watch(page, errors);
  await withCoins(page, 1);

  await page.goto('/#kerb');
  await page.getByTestId('kerb-to-hall-steps').click();
  const before = await purse(page);

  await page.getByTestId('kerb-way-flag').click();
  await expect(page.getByTestId('kerb-refusal')).toContainText('Not enough coins');
  // Refused before anything moved.
  expect(await purse(page)).toBe(before);
  await page.getByTestId('kerb-refusal-close').click();

  // Walking is free, and it is offered to the same raccoon in the same minute.
  await page.getByTestId('kerb-way-walk').click();
  await expect(page.getByTestId('kerb-quote-fare')).toContainText('Costs nothing');
  await page.getByTestId('kerb-agree').click();
  await page.getByTestId('kerb-skip').click({ timeout: 30_000 });
  await expect(page.getByTestId('kerb-arrived')).toBeVisible({ timeout: 30_000 });
  expect(await purse(page)).toBe(before);
  expect(errors).toEqual([]);
});

test('somewhere nothing runs to says so, and offers another kerb', async ({ page }) => {
  const errors: string[] = [];
  watch(page, errors);
  await withCoins(page, 500);

  await page.goto('/#kerb');
  await page.getByTestId('kerb-to-lampside').click();
  await page.getByTestId('kerb-way-flag').click();
  await expect(page.getByTestId('kerb-refusal')).toContainText('Nothing runs there yet');
  expect(errors).toEqual([]);
});

test('the Kerb at five sizes', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const known = SCREEN_SIZES.some(
    (entry) => entry.width === viewport.width && entry.height === viewport.height,
  );
  expect(known).toBe(true);

  const errors: string[] = [];
  watch(page, errors);
  await withCoins(page, 500);

  await page.goto('/#kerb');
  await expect(page.getByTestId('kerb-screen')).toBeVisible();
  await page.screenshot({ path: `${OUT}/kerb-${size}.png` });

  await page.getByTestId('kerb-to-hall-steps').click();
  // Picking a kerb scrolls the ways into view; let it settle before the shot.
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/kerb-ways-${size}.png` });

  await page.getByTestId('kerb-way-flag').click();
  await expect(page.getByTestId('kerb-sheet')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/kerb-quote-${size}.png` });

  await page.getByTestId('kerb-agree').click();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/kerb-waiting-${size}.png` });

  await page.getByTestId('kerb-board').click({ timeout: 60_000 });
  await page.getByTestId('kerb-skip').click({ timeout: 30_000 });
  await expect(page.getByTestId('kerb-arrived')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${OUT}/kerb-arrived-${size}.png` });

  expect(errors).toEqual([]);
});
