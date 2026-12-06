/**
 * A day ending, in a browser: the recap, and where the day goes afterwards.
 *
 * What this does not do is sit through a day. A sim day is thirty-six real
 * minutes by design (`CLOCK.secondsPerSimHour`), so a test that entered the
 * flat and waited for midnight would be the slowest thing in the repo and
 * the first to be skipped. The chain is tested in two halves instead, and
 * both halves are the shipping code:
 *
 *  - the recap screen itself, driven through `?recap`, which runs made-up
 *    readings through the real `summariseDay` and the real component;
 *  - the day afterwards, by writing a finished week into the same
 *    localStorage key the game writes, then reading it back on Events,
 *    Stats and the Leaderboard through the real zod parse.
 *
 * The part neither half covers is the clock turning over, which is why
 * `packages/sim/src/clock/stepper.test.ts` asserts the day's length.
 */

import { test, expect } from '@playwright/test';

const DAYS_KEY = 'roomate.days.v1';

/** One finished day, in the shape the game persists. */
const DAY = {
  day: 3,
  score: 78,
  grade: 'A',
  line: 'Good day. Nothing caught fire.',
  choresDone: 5,
  cleanliness: 72,
  balanceStart: 43000,
  balanceEnd: 61500,
  purseEarned: 24000,
  rentPaid: true,
  daysUntilRent: 4,
  lowestNeed: 'social',
  lowestNeedValue: 31,
  mates: [
    { id: 'boss', name: 'The Boss', doing: 'Tidying' },
    { id: 'billpayer', name: 'The Bill-Payer', doing: 'Working' },
  ],
  ledger: [
    { minute: 500, label: 'A chore, done', amount: 4500 },
    { minute: 1020, label: 'Rent, paid', amount: -120000 },
  ],
};

test('the recap shows the day that ended, with a grade and the receipts', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a flow test.');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/?recap=day');

  const recap = page.getByTestId('day-recap');
  await expect(recap).toBeVisible();

  // A grade, and a real one: a band letter, then the score counting up to it.
  await expect(page.getByTestId('recap-grade')).toHaveText(/^[SABCD]\d{1,3}$/);

  // The receipts are folded away until asked for, then they are itemised.
  await expect(page.getByTestId('recap-ledger')).toHaveCount(0);
  await page.getByTestId('recap-receipts').click();
  const ledger = page.getByTestId('recap-ledger');
  await expect(ledger).toBeVisible();
  expect(await ledger.locator('li').count()).toBeGreaterThan(0);
  // Every line is a time and a signed amount, never a bare number.
  await expect(ledger.locator('li').first()).toHaveText(/\d\d:\d\d/);
  await expect(ledger.locator('li').first()).toHaveText(/[+-]/);

  // And there is a way on from it: on screen, opaque and pressable. The
  // footer is held back while the bands arrive, and a button held back with
  // opacity alone is still a tap target over a card that is not ready — so
  // the opacity is asserted, not only the enabled state.
  const onward = page.getByTestId('recap-continue');
  await expect(onward).toBeVisible();
  await expect(onward).toBeEnabled();
  // A string, because the e2e project has no DOM types: the same way
  // hud-layout.spec.ts reads computed styles out of the page.
  await expect
    .poll(async () =>
      page.evaluate(`
        (() => {
          const button = document.querySelector('[data-testid="recap-continue"]');
          const foot = button && button.parentElement;
          return foot ? getComputedStyle(foot).opacity : '0';
        })()
      `),
    )
    .toBe('1');
  expect(errors).toEqual([]);
});

test('a finished day reaches the week, the stats and the season', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a flow test.');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.addInitScript(
    `window.localStorage.setItem('${DAYS_KEY}', ${JSON.stringify(JSON.stringify([DAY]))})`,
  );

  // Events keeps the log of what happened.
  await page.goto('/#events');
  await expect(page.getByTestId('events-screen')).toBeVisible();
  await expect(page.getByTestId(`events-log-${String(DAY.day)}`)).toContainText(DAY.line);

  // Stats keeps the week, graded.
  await page.goto('/#stats');
  await expect(page.getByTestId(`stats-day-${String(DAY.day)}`)).toContainText(DAY.grade);

  // And the season table stops being empty the moment one day exists.
  await page.goto('/#leaderboard');
  await expect(page.getByTestId('leaderboard-empty')).toHaveCount(0);
  await expect(page.getByTestId('leaderboard-you')).toBeVisible();

  expect(errors).toEqual([]);
});
