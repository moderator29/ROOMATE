/**
 * Life, proved in a browser: fall ill and recover, be looked after by a
 * roommate, and go out and feel the morning after.
 *
 * Every assertion is about what a player sees or what the save holds. The
 * arithmetic itself is tested in `packages/sim/src/life`; this is the
 * evidence that the screen is wired to it and that the coins really leave
 * the purse.
 *
 * A sim day is thirty-six real minutes and the clock only moves inside the
 * flat, so days pass here by reloading with `?clock=day:hour`. The seed is
 * written only when the save is missing, so a reload keeps the Spell.
 */

import { expect, test, type Page } from '@playwright/test';
import { PURSE, seedLife, storedCoins, storedLife } from './laneQ-seed.ts';

/** Only the phone project: this spec is behaviour, not a contact sheet. */
test.skip(({ viewport }) => (viewport?.width ?? 0) !== 390, 'phone only');

/**
 * Open the Life screen at an hour of the test's choosing.
 *
 * The wait is long on purpose: the first navigation of a run arrives while
 * the development server is still compiling the route, and a five second
 * default fails a test that is only slow once.
 */
async function openLife(page: Page, query: string): Promise<void> {
  await page.goto(`/?${query}#life`);
  await expect(page.getByTestId('life-screen')).toBeVisible({ timeout: 20_000 });
}

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('you fall ill, walk into the Mend, and come home mended', async ({ page }) => {
  const errors = watchConsole(page);
  await seedLife(page);

  await openLife(page, 'life=ill&clock=5:12');
  await expect(page.getByTestId('life-stage')).toHaveText('Off-colour');

  // A day passes with nobody doing anything about it.
  await openLife(page, 'clock=6:13');
  await expect(page.getByTestId('life-stage')).toHaveText('Properly ill');

  // Walking in is a choice, and it is priced. The purse is read afterwards.
  await page.getByTestId('life-do-go-to-mend').click();
  await expect(page.getByTestId('life-stage')).toHaveText('At the Mend');
  await expect(page.getByTestId('life-burden')).toBeVisible();

  // A day at the Mend and two mending at home.
  await openLife(page, 'clock=10:12');
  await expect(page.getByTestId('life-ending')).toBeVisible();
  await expect(page.getByTestId('life-ending')).toContainText('Mended');

  await page.getByTestId('life-ending-done').click();
  await expect(page.getByTestId('life-night')).toBeVisible();

  // The clinic took 420 Coins out of a 1,845 purse and nothing else did.
  expect(await storedCoins(page)).toBe(PURSE - 420 * 100);

  expect(errors).toEqual([]);
});

test('a roommate who looks after you turns it around', async ({ page }) => {
  const errors = watchConsole(page);
  await seedLife(page);
  await openLife(page, 'life=ill&clock=5:12');

  await expect(page.getByTestId('life-helpers')).toContainText('Nobody has looked in');

  // The Bill-Payer brings soup and covers the chores: two acts of care, which
  // is what Off-colour asks for.
  // The picker shows short names, so three of them fit at 360 pixels wide.
  await page.getByTestId('life-carer').getByText('Bill-Payer').click();
  await page.getByTestId('life-do-soup').click();
  await page.getByTestId('life-do-cover-chores').click();
  await expect(page.getByTestId('life-care')).toContainText('Looked after. That is what turns it.');
  await expect(page.getByTestId('life-helpers')).toContainText('The Bill-Payer');

  await openLife(page, 'clock=6:13');
  await expect(page.getByTestId('life-ending')).toContainText('Shook it off');
  await expect(page.getByTestId('life-ending-stuck')).toContainText('The Bill-Payer');

  // The bond moved, and it moved for the raccoon who turned up.
  const life = await storedLife(page);
  expect(life.bonds['billpayer']).toBeGreaterThan(0);

  expect(errors).toEqual([]);
});

test('a night out says its price, takes it, and has a morning after', async ({ page }) => {
  const errors = watchConsole(page);
  await seedLife(page);
  await openLife(page, 'clock=5:21');

  await expect(page.getByTestId('life-night-total')).toContainText('100');
  await page.getByTestId('life-night-company').getByText('Both of them').click();
  await expect(page.getByTestId('life-night-total')).toContainText('250');

  await page.getByTestId('life-night-go').click();
  await expect(page.getByTestId('life-stage')).toHaveText('Out');

  // Six sim hours out: three in the morning, and the morning after begins.
  await openLife(page, 'clock=6:4');
  await expect(page.getByTestId('life-stage')).toHaveText('The morning after');

  // Nobody left water out, so it is a rough one.
  await openLife(page, 'clock=6:18');
  await expect(page.getByTestId('life-ending')).toContainText('Rough morning');

  // The quote was 250 Coins and the quote is what left the purse.
  expect(await storedCoins(page)).toBe(PURSE - 250 * 100);

  expect(errors).toEqual([]);
});
