/**
 * The journeys, screen to screen, at the sizes in CLAUDE.md section 3.
 *
 * Thirty screens had been photographed one at a time; nobody had walked
 * between them. This spec walks the three journeys every player meets —
 * boot to play, open a panel and come back out, buy something and find it —
 * and photographs each step it passes, so a break between two screens shows
 * up in the frames rather than only in the code.
 *
 * It also holds the two rules the walk found broken, as assertions rather
 * than pictures: a screen reached from a link must have a way back into the
 * game, and the first screens of the game must fit the main target size
 * without scrolling.
 */

import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';

const OUT = 'docs/screens/flows';

/** Screens opened from a link, and where Back should put the player. */
const DEEP_LINKS = [
  { route: 'jar', lands: 'home' },
  { route: 'trail', lands: 'jar' },
  { route: 'wardrobe', lands: 'inventory' },
  { route: 'life', lands: 'home' },
  { route: 'map', lands: 'home' },
] as const;

function sizeOf(page: Page): string {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  return `${viewport.width}x${viewport.height}`;
}

/** How far past its own frame a scrolling area runs. Zero is the pass. */
async function overflow(page: Page, selector: string): Promise<number> {
  return page.evaluate((css) => {
    const node = document.querySelector(css);
    if (node === null) return -1;
    return node.scrollHeight - node.clientHeight;
  }, selector);
}

test.describe('the journeys', () => {
  test('boot to the title to the flat', async ({ page }, testInfo) => {
    /*
     * The flat compiles and warms three.js on the first load, and a frame
     * of it at 1440x900 is read back pixel by pixel under software
     * rendering: there is no GPU here, so the capture itself is slow.
     */
    test.setTimeout(300_000);
    const size = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: size });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/play');
    await expect(page.getByTestId('boot-screen')).toBeVisible();
    await page.screenshot({ path: `${OUT}/journey-1-boot-${size}.png` });

    await throughTheDoor(page);
    /*
     * Let the entrance finish. The title fades its wordmark, tagline and
     * buttons up over about a second, and the button becomes visible at the
     * start of that, not the end — a shot taken on the bare expectation
     * catches a dim screen and reads as a washed-out design rather than an
     * animation caught mid-step.
     */
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/journey-2-title-${size}.png` });

    // Play asks a new player who is moving in, and goes into the flat: the
    // tour no longer stands in the doorway. See state/welcome.ts.
    await throughTheDoor(page);
    await page.getByTestId('play-button').click();
    await page.getByTestId('start-button').click({ timeout: 60_000 });
    await expect(page).toHaveURL(/#play$/);
    await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/journey-3-flat-${size}.png` });

    expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('the tour, offered rather than standing in the doorway', async ({ page }, testInfo) => {
    // Two fresh pages, each rendering the raccoon: three.js twice over.
    test.setTimeout(120_000);
    const size = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: size });

    /*
     * The two cards are seeded rather than clicked through, so neither shot
     * can catch the screen mid-step: what is being proved here is that each
     * card fits, not that the button works, which welcome-shots covers.
     */
    for (const card of [
      { done: [] as string[], step: 'hello', file: 'journey-4-tour' },
      { done: ['hello'], step: 'account', file: 'journey-5-tour-account' },
    ]) {
      const profile = JSON.stringify(
        JSON.stringify({ welcome: { done: card.done, skipped: false } }),
      );
      const fresh = await page.context().newPage();
      await fresh.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${profile})`);
      await fresh.goto('/#welcome');
      const screen = fresh.getByTestId('welcome-screen');
      await expect(screen).toHaveAttribute('data-step', card.step);
      await fresh.waitForTimeout(900);
      await fresh.screenshot({ path: `${OUT}/${card.file}-${size}.png` });

      // Stacked, "Skip the tour" sat under the bottom edge at 844x390.
      expect(await overflow(fresh, '[data-testid=welcome-screen]')).toBeLessThanOrEqual(0);
      await expect(fresh.getByTestId('welcome-skip')).toBeInViewport();
      await fresh.close();
    }
  });

  test('the home board holds the whole menu in one view', async ({ page }, testInfo) => {
    const size = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: size });

    await page.goto('/#home');
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/journey-6-home-${size}.png` });

    // Play is the first thing anybody reaches for. It was below the fold.
    await expect(page.getByTestId('menu-play')).toBeInViewport();
    expect(await overflow(page, '[data-testid=home-screen] main')).toBeLessThanOrEqual(0);
  });

  test('a screen opened from a link has a way back into the game', async ({ page }, testInfo) => {
    const size = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: size });

    for (const link of DEEP_LINKS) {
      await page.goto(`/#${link.route}`);
      const back = page.getByRole('button', { name: 'Go back' }).first();
      await expect(back).toBeVisible();
      await back.click();
      // Not `about:blank`: Back used to walk out of the game altogether.
      await expect(page).toHaveURL(new RegExp(`#${link.lands}$`));
    }

    await page.goto('/#jar');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/journey-7-jar-${size}.png` });
  });

  test('buying something: the shelf, the counter, sold, the plan', async ({ page }, testInfo) => {
    const size = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: size });

    await page.goto('/#shop');
    await expect(page.getByTestId('shop-screen')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/journey-8-shop-${size}.png` });

    // A tap on the shelf puts the thing on the counter; Buy is said there.
    await page.getByRole('tab', { name: 'For the flat' }).click();
    await page.getByTestId('shop-buy-laundry-basket').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/journey-9-counter-${size}.png` });

    await page.getByTestId('shop-confirm').click();
    // Sold is the way on, not a dead end: the next thing to do is on the counter.
    await expect(page.getByTestId('shop-receipt-place')).toBeVisible();
    await expect(page.getByTestId('shop-flight')).toHaveCount(0);
    await page.screenshot({ path: `${OUT}/journey-10-sold-${size}.png` });

    await page.getByTestId('shop-receipt-place').click();
    await expect(page).toHaveURL(/#place$/);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/journey-11-bag-${size}.png` });
  });
});
