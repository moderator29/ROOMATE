/**
 * Work, proved in a browser: take a shift, be paid, be paid less for being
 * late, and be refused for want of the right paper.
 *
 * Every assertion is about what a player sees. The arithmetic itself is
 * tested in `packages/sim/src/work`; this is the evidence that the screens
 * are wired to it and that the coins really arrive in the Jar.
 */

import { expect, test, type Page } from '@playwright/test';
import { seedWork } from './laneM-seed.ts';

/** Only the phone project: this spec is behaviour, not a contact sheet. */
test.skip(({ viewport }) => (viewport?.width ?? 0) !== 390, 'phone only');

/** The board, standing at a job, at an hour of its own choosing. */
async function openWork(page: Page, job: string, clock: string): Promise<void> {
  await page.goto(`/?work=${job}&clock=${clock}#work`);
  /* The first load of a cold dev server is longer than an assertion waits. */
  await expect(page.getByTestId('work-screen')).toBeVisible({ timeout: 60_000 });
}

/** Work the three beats of whatever shift is running, picking one answer. */
async function workTheShift(page: Page, which: 'first' | 'last'): Promise<void> {
  for (let beat = 0; beat < 3; beat += 1) {
    await expect(page.getByTestId('beat-prompt')).toBeVisible();
    const options = page.getByTestId(/^option-/);
    const button = which === 'first' ? options.first() : options.last();
    await button.click();
    await expect(page.getByTestId('beat-reply')).toBeVisible();
    await page.getByTestId('beat-next').click();
  }
}

/**
 * Move to another screen without reloading the page.
 *
 * The seed is an init script, so it runs again on every real navigation and
 * would put the save back as it was before the shift. The shell is a hash
 * router, so changing the hash is a screen change and not a page load — and
 * it is also what a player does when they tap a link.
 */
async function hashTo(page: Page, route: string): Promise<void> {
  await page.evaluate((next) => {
    window.location.hash = next;
  }, route);
  await expect(page.getByTestId(`${route}-screen`)).toBeVisible();
}

/** What the Jar says the balance is, in whole Coins. */
async function jarBalance(page: Page): Promise<number> {
  await hashTo(page, 'jar');
  const text = await page.getByTestId('jar-balance-amount').innerText();
  return Number.parseInt(text.replace(/[^0-9]/g, ''), 10);
}

test('a shift pays, and the Trail says what it was for', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await seedWork(page);

  await openWork(page, 'crate-sort', '1:12:0');
  await expect(page.getByTestId('shift-crate-sort')).toBeVisible();
  await page.getByTestId('start-crate-sort').click();

  await workTheShift(page, 'first');

  // The payslip, with the shift's own rate on it and a total above it.
  await expect(page.getByTestId('pay-slip')).toBeVisible();
  await expect(page.getByTestId('slip-total')).toBeVisible();
  await expect(page.getByTestId('slip-punctuality')).toContainText(/on time/i);
  const total = await page.getByTestId('slip-total').innerText();
  const paid = Number.parseInt(total.replace(/[^0-9]/g, ''), 10);
  // The crate sorter pays 170 before shares; a good run pays more.
  expect(paid).toBeGreaterThanOrEqual(170);

  await page.getByTestId('slip-done').click();

  // The coins are in the Jar, and the Trail names the shift.
  await hashTo(page, 'trail');
  await expect(page.getByText('Crate sorter at The Green Crate')).toBeVisible();

  expect(errors).toEqual([]);
});

test('turning up late pays less, and says so', async ({ page }) => {
  await seedWork(page);

  // On time, at the top of the hour.
  await openWork(page, 'crate-sort', '1:12:0');
  await page.getByTestId('start-crate-sort').click();
  await workTheShift(page, 'first');
  const onTime = Number.parseInt(
    (await page.getByTestId('slip-total').innerText()).replace(/[^0-9]/g, ''),
    10,
  );

  // The same shift, the next hour, half an hour after the call.
  await openWork(page, 'crate-sort', '1:13:30');
  await expect(page.getByTestId('shift-crate-sort')).toContainText(/late/i);
  await page.getByTestId('start-crate-sort').click();
  await workTheShift(page, 'first');

  await expect(page.getByTestId('slip-punctuality')).toContainText(/30 minutes late/i);
  await expect(page.getByTestId('slip-late')).toBeVisible();
  const late = Number.parseInt(
    (await page.getByTestId('slip-total').innerText()).replace(/[^0-9]/g, ''),
    10,
  );
  expect(late).toBeLessThan(onTime);
});

test('no work permit, no shift, and it says which paper', async ({ page }) => {
  await seedWork(page, { permit: false });
  await openWork(page, 'hall-porter', '1:6:0');

  await expect(page.getByTestId('work-no-permit')).toBeVisible();
  await expect(page.getByTestId('start-hall-porter')).toBeDisabled();
  await expect(page.getByTestId('why-hall-porter')).toContainText(/work permit/i);

  // The way out is on the screen, and it goes to the right place.
  await page.getByTestId('work-get-permit').click();
  await expect(page.getByTestId('papers-screen')).toBeVisible();
});

test('an odd job needs no paperwork at all', async ({ page }) => {
  await seedWork(page, { permit: false });
  await openWork(page, 'shift-the-bins', '1:3:0');
  const before = await jarBalance(page);
  await hashTo(page, 'work');
  await expect(page.getByTestId('odd-shift-the-bins')).toBeVisible();
  await page.getByTestId('take-shift-the-bins').click();

  await expect(page.getByTestId('pay-slip')).toBeVisible();
  await page.getByTestId('slip-done').click();

  expect(await jarBalance(page)).toBe(before + 20);
});

test('the Roster can be signed on to, and shows what it expects', async ({ page }) => {
  await seedWork(page);
  await openWork(page, 'night-counter', '1:18:0');

  await page.getByTestId('sign-on-shelf-books').click();
  await expect(page.getByTestId('roster-signed')).toBeVisible();
  await expect(page.getByTestId('roster-misses')).toContainText(/0 of 2/);

  // On the books here, so the shift pays its sixth more.
  await page.getByTestId('start-night-counter').click();
  await workTheShift(page, 'first');
  await expect(page.getByTestId('slip-roster')).toBeVisible();
});

test('the level-gated shift says what it wants', async ({ page }) => {
  await seedWork(page);
  await openWork(page, 'showroom-floor', '1:11:0');
  await expect(page.getByTestId('start-showroom-floor')).toBeDisabled();
  await expect(page.getByTestId('why-showroom-floor')).toContainText(/done this before/i);
});

test('walking out pays nothing, and is said out loud', async ({ page }) => {
  await seedWork(page);
  await openWork(page, 'crate-sort', '1:12:0');
  const before = await jarBalance(page);
  await hashTo(page, 'work');
  await page.getByTestId('start-crate-sort').click();
  await expect(page.getByTestId('beat-prompt')).toBeVisible();
  await page.getByTestId('shift-walk-out').click();

  await expect(page.getByTestId('work-roster-note')).toContainText(/walked out/i);
  expect(await jarBalance(page)).toBe(before);
});
