/**
 * The money screens, driven the way a player drives them.
 *
 * Not "does it render": does the guard actually stop a send, does a send
 * that goes through land in the Trail, does paying a request move the coins
 * once, and does a goal's bar move when something is put by.
 *
 * The save is seeded before the page loads, so every test starts from a
 * player who has lived here a few days and has somebody to send to.
 */

import { test, expect, type Page } from '@playwright/test';
import { seed } from './jarSeed';

/** Whether the build under test lets Coin be sent: set for the run and the dev server alike. */
const SENDING = process.env['VITE_SEND_COIN'] === '1';

/**
 * Go to a screen and wait until the shell has finished crossing to it.
 *
 * A hash change is a transition, not a reload: for a third of a second the
 * screen being left is still in the document, aria-hidden and inert. Waiting
 * for exactly one of the incoming screen is what keeps an assertion from
 * reading the one on its way out.
 */
async function open(page: Page, hash: string, testId: string): Promise<void> {
  await page.goto(`/${hash}`);
  await expect(page.getByTestId(testId)).toHaveCount(1);
  await expect(page.getByTestId(testId)).toBeVisible();
}

/** Fails the test on anything the browser logged as an error. */
function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test.describe('the Jar', () => {
  test('shows the balance, the goal row and what is owed', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#jar', 'jar-screen');

    // 799 Coins reads as 799: the compact form only kicks in at a thousand.
    await expect(page.getByTestId('jar-balance-amount')).toContainText('799');
    // Nothing is being saved for yet, so the goal panel offers to open one.
    await expect(page.getByTestId('jar-open-goal')).toBeVisible();
    // One request is waiting on the player, drawn only where it can be paid.
    await expect(page.getByTestId('pay-1')).toHaveCount(SENDING ? 1 : 0);
    // A lapsed paper beats everything else on the Papers row.
    await expect(page.getByTestId('jar-papers')).toContainText('lapsed');

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});

test.describe('with sending shut', () => {
  test.skip(SENDING, 'This build has sending open.');

  test('no money screen offers a way to send Coin, and the old links lead to the Jar', async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await seed(page);
    for (const hash of ['#send', '#ask']) {
      await open(page, hash, 'jar-screen');
      await expect(page).toHaveURL(/#jar$/);
    }
    await expect(page.getByTestId('jar-stash')).toBeVisible();
    await expect(page.getByTestId('jar-trail')).toBeVisible();
    for (const gone of ['jar-send', 'jar-ask', 'jar-owed', 'jar-waiting', 'pay-1']) {
      await expect(page.getByTestId(gone), gone).toHaveCount(0);
    }
    // What was sent before is history, and history is not hidden.
    await open(page, '#trail', 'trail-screen');
    await expect(page.getByText('The pizza')).toBeVisible();

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});

test.describe('Send', () => {
  test.skip(!SENDING, 'Sending Coin is shut: run with VITE_SEND_COIN=1.');

  test('the guard stops a send the player cannot afford', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#send', 'send-screen');

    await page.getByTestId('send-to').fill('freeloader');
    await page.getByTestId('send-amount').fill('5000');

    // The guard's own words, and the button is off while it is saying them.
    await expect(page.getByTestId('send-stops')).toContainText('Not enough coins in the jar.');
    await expect(page.getByTestId('send-submit')).toBeDisabled();

    // Bring it back inside the balance and the button comes alive.
    await page.getByTestId('send-amount').fill('25');
    await expect(page.getByTestId('send-stops')).toBeHidden();
    await expect(page.getByTestId('send-submit')).toBeEnabled();

    expect(errors, errors.join(' | ')).toEqual([]);
  });

  test('a handle outside the flat is stopped: coins never leave for nowhere', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#send', 'send-screen');

    await page.getByTestId('send-to').fill('tinroof');
    await page.getByTestId('send-amount').fill('25');
    await expect(page.getByTestId('send-stops')).toContainText('only to your roommates');
    await expect(page.getByTestId('send-submit')).toBeDisabled();

    // A roommate's chip fills the name in, and the button comes alive.
    await page.getByTestId('contact-freeloader').click();
    await expect(page.getByTestId('send-to')).toHaveValue('freeloader');
    await expect(page.getByTestId('send-submit')).toBeEnabled();

    expect(errors, errors.join(' | ')).toEqual([]);
  });

  test('a send that goes through gives a receipt and lands in the Trail', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#send', 'send-screen');

    await page.getByTestId('send-to').fill('freeloader');
    await page.getByTestId('send-amount').fill('25');
    await page.getByTestId('send-note').fill('coffee and regret');
    await page.getByTestId('send-submit').click();

    await expect(page.getByTestId('send-receipt')).toBeVisible();
    await expect(page.getByTestId('send-receipt')).toContainText('freeloader');
    // 799 less 25.
    await expect(page.getByTestId('send-receipt')).toContainText('774');

    await page.getByTestId('receipt-done').click();
    await expect(page.getByTestId('jar-screen')).toBeVisible();
    await expect(page.getByTestId('jar-balance-amount')).toContainText('774');

    await open(page, '#trail', 'trail-screen');
    await expect(page.getByText('coffee and regret')).toBeVisible();

    // And the Out tab keeps it while the In tab does not.
    await page.getByTestId('segment-out').click();
    await expect(page.getByText('coffee and regret')).toBeVisible();
    await page.getByTestId('segment-in').click();
    await expect(page.getByText('coffee and regret')).toBeHidden();

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});

test.describe('the Trail', () => {
  test('groups by day, totals each day, and opens a line', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#trail', 'trail-screen');

    // Five days in the seeded ledger, newest first.
    await expect(page.getByTestId('trail-day-200')).toBeVisible();
    await expect(page.getByTestId('trail-day-1')).toBeVisible();
    await expect(page.getByTestId('trail-totals')).toBeVisible();

    // A tap on a line says what it was.
    await page.getByTestId('trail-line-4').click();
    await expect(page.getByTestId('trail-sheet')).toContainText('The pizza');
    await expect(page.getByTestId('trail-sheet')).toContainText('tinroof');

    expect(errors, errors.join(' | ')).toEqual([]);
  });

  test('search finds a line by its note, and says so when it does not', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#trail', 'trail-screen');

    await page.getByTestId('trail-search').fill('noodles');
    await expect(page.getByTestId('trail-results')).toContainText('Instant noodles');

    await page.getByTestId('trail-search').fill('yacht');
    await expect(page.getByTestId('trail-search-empty')).toBeVisible();

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});

test.describe('Ask', () => {
  test.skip(!SENDING, 'Sending Coin is shut: run with VITE_SEND_COIN=1.');

  test('pays a request once: the row goes and the coins move once', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#ask', 'ask-screen');

    await expect(page.getByTestId('request-1')).toBeVisible();
    await page.getByTestId('pay-1').click();

    // Paid, so it leaves the list of what is owed and cannot be paid again.
    await expect(page.getByTestId('request-1')).toBeHidden();

    // 799 less the 40 that were asked for, and only once.
    await open(page, '#jar', 'jar-screen');
    await expect(page.getByTestId('jar-balance-amount')).toContainText('759');

    // Reloading does not bring it back: the request is settled on disk.
    await open(page, '#ask', 'ask-screen');
    await expect(page.getByTestId('request-1')).toBeHidden();
    await open(page, '#jar', 'jar-screen');
    await expect(page.getByTestId('jar-balance-amount')).toContainText('759');

    expect(errors, errors.join(' | ')).toEqual([]);
  });

  test('a request of your own can be taken back', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#ask', 'ask-screen');

    await expect(page.getByTestId('request-2')).toBeVisible();
    await page.getByTestId('cancel-2').click();
    await expect(page.getByTestId('request-2')).toBeHidden();

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});

test.describe('the Stash', () => {
  test('opens a goal and the bar moves when something is put by', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#stash', 'stash-screen');

    await page.getByTestId('goal-label').fill('A better chair');
    await page.getByTestId('goal-target').fill('240');
    await page.getByTestId('goal-open').click();

    // Sixty already put by, against a target of two hundred and forty.
    const bar = page.getByTestId('goal-bar-1').getByRole('progressbar');
    await expect(bar).toHaveAttribute('aria-valuenow', '25');

    // Put sixty more by and the same bar reads half.
    await page.getByTestId('stash-amount').fill('60');
    await page.getByTestId('stash-in').click();
    await expect(bar).toHaveAttribute('aria-valuenow', '50');
    await expect(page.getByTestId('stash-pot-amount')).toContainText('120');

    // And the Jar now leads with that goal rather than offering to open one.
    await open(page, '#jar', 'jar-screen');
    await expect(page.getByTestId('jar-goal-bar')).toBeVisible();
    await expect(page.getByTestId('jar-goal-open')).toContainText('A better chair');

    expect(errors, errors.join(' | ')).toEqual([]);
  });

  test('refuses to take out more than is there, in the model’s own words', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#stash', 'stash-screen');

    await page.getByTestId('stash-amount').fill('500');
    await page.getByTestId('stash-out').click();
    await expect(page.getByTestId('stash-refusal')).toContainText('Not that much put by.');
    await expect(page.getByTestId('stash-pot-amount')).toContainText('60');

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});

test.describe('Papers', () => {
  test('shows what is held, what has lapsed and what is still to get', async ({ page }) => {
    const errors = watchConsole(page);
    await seed(page);
    await open(page, '#papers', 'papers-screen');

    await expect(page.getByTestId('paper-resident-card')).toContainText('Never lapses');
    await expect(page.getByTestId('paper-health-card')).toContainText('Lapsed');
    await expect(page.getByTestId('paper-transit-pass')).toContainText('days left');
    await expect(page.getByTestId('paper-missing-driving-licence')).toBeVisible();

    expect(errors, errors.join(' | ')).toEqual([]);
  });
});
