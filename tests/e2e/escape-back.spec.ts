/**
 * Escape leaves the screen, and knows when not to.
 *
 * Desktop first for once, because this is a keyboard control and a phone
 * has no Escape key — but it is checked on a phone viewport too, since a
 * desktop browser at 844x390 is a real way people test the game and the key
 * must not behave differently there.
 *
 * The three refusals matter more than the key itself. A key that fires over
 * an open sheet closes the sheet *and* leaves the screen; a key that fires
 * in a text field throws away what somebody was typing; a key that fires on
 * Home does what no button does.
 */

import { expect, test, type Page } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 1_500_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function openShell(page: Page, route: string): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto(`/#${route}`);
}

test.describe('Escape on a keyboard', () => {
  test('leaves a screen the way its back arrow does', async ({ page }) => {
    await openShell(page, 'settings');
    await expect(page.getByTestId('settings-screen')).toBeVisible({ timeout: 30_000 });

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 10_000 });
    expect(page.url()).toContain('#home');
  });

  test('follows the table, not a guess, from a screen two deep', async ({ page }) => {
    /* The Jar's own screens return to the Jar, never straight to Home. */
    await openShell(page, 'papers');
    await expect(page.getByTestId('papers-screen')).toBeVisible({ timeout: 30_000 });

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('jar-screen')).toBeVisible({ timeout: 10_000 });

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 10_000 });
  });

  test('does nothing on Home, which has nowhere to go back to', async ({ page }) => {
    await openShell(page, 'home');
    await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 30_000 });

    await page.keyboard.press('Escape');
    /* Still here, a moment later: a key that did something slowly would
     * pass a check taken immediately. */
    await page.waitForTimeout(500);
    await expect(page.getByTestId('home-screen')).toBeVisible();
  });

  test('stays out of the way while somebody is typing', async ({ page }) => {
    /*
     * Escape in a text field is how you abandon what you are writing, and
     * some browsers bind it that way. A screen that jumped out from under a
     * half-typed message would be worse than having no key at all.
     */
    await openShell(page, 'stash');
    await expect(page.getByTestId('stash-screen')).toBeVisible({ timeout: 30_000 });

    const field = page.getByTestId('goal-label');
    await field.click();
    await field.fill('Scrapper');
    await page.keyboard.press('Escape');

    await page.waitForTimeout(500);
    await expect(page.getByTestId('stash-screen')).toBeVisible();

    /* And once the field is not the one holding the keyboard, it works. */
    await page.getByTestId('stash-screen').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('jar-screen')).toBeVisible({ timeout: 10_000 });
  });

  test('closes the thing on top instead of leaving the screen under it', async ({ page }) => {
    /*
     * The whole reason `dismissStack.ts` exists. Two `window` listeners for
     * one key: without the counter, this Escape closes the sheet *and*
     * takes the player out of the Bag in the same keystroke, and the sheet
     * they meant to dismiss is gone along with the screen behind it.
     */
    await openShell(page, 'shop');
    await expect(page.getByTestId('shop-screen')).toBeVisible({ timeout: 30_000 });

    /* The bag starts empty, so the sheet needs something to open on. A
     * basket, bought the way a player buys one, then on to the Bag from the
     * Shop so history holds the Shop behind it. */
    await page.getByRole('tab', { name: 'All' }).click();
    await page.getByTestId('shop-buy-laundry-basket').click();
    await page.getByTestId('shop-confirm').click();
    await page.getByTestId('shop-receipt-keep').click();
    await expect(page.getByTestId('shop-receipt')).toBeHidden();
    await page.getByTestId('shop-to-bag').click();
    await expect(page.getByTestId('inventory-screen')).toBeVisible({ timeout: 10_000 });

    /* By what the button says, not by a test id: the tile's id carries the
     * line's own number, which belongs to the bag and not to this test. */
    await page
      .getByRole('button', { name: /^Look at /i })
      .first()
      .click();
    const sheet = page.getByTestId('inventory-sheet');
    await expect(sheet).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden({ timeout: 10_000 });

    /*
     * Still in the Bag, and checked by the address bar rather than by what
     * is drawn. `history.back()` lands on a later tick, so a screen that
     * was leaving would still be on screen for a moment and "the Bag is
     * visible" would pass while the player was already on their way out.
     * The hash moves with the navigation and settles with it.
     */
    await page.waitForTimeout(600);
    expect(page.url()).toContain('#inventory');
    await expect(page.getByTestId('inventory-screen')).toBeVisible();

    /*
     * And the next one leaves, so the key is not dead afterwards — back to
     * the Shop, which is where this player actually came from. The table
     * would have said Home; history knows better, and that is the whole
     * point of the table being a fallback rather than the route.
     */
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('shop-screen')).toBeVisible({ timeout: 10_000 });
  });
});
