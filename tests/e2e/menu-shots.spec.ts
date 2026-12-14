/**
 * The main menu at the four playing sizes.
 *
 * Matched against `docs/refs/identity/02-main-menu-landscape.png`, the
 * founder's menu board of 10 December. Two lines on what is matched, as
 * `CLAUDE.md` §5 asks:
 *
 * - **Rank, not colour.** One gold action, taller than the rest, with every
 *   other row the same purple under it — the board's own hierarchy, and
 *   what its README says to take: "card weights, gold for the one important
 *   action".
 * - **The slogan under the wordmark**, which that README says is now the
 *   game's own.
 *
 * Not matched, and deliberately: the board's helicopter, its invented place
 * names, and "Comfort: 85%" — its README lists all three as things we do
 * not take.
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

async function openMenu(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#home');
  await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 30_000 });
}

test.describe('the main menu', () => {
  test('ranks its rows instead of colouring them', async ({ page }) => {
    await openMenu(page);

    const play = page.getByTestId('menu-play');
    /* A player with a raccoon is offered their look, a new one the creator. */
    const create = page.getByTestId('menu-wardrobe').or(page.getByTestId('menu-create'));
    await expect(play).toBeVisible();
    await expect(create).toBeVisible();

    /* The one action the player came for is visibly the largest thing in
     * the stack — a hierarchy a screenshot can be checked against. */
    const hero = await play.boundingBox();
    const ordinary = await create.boundingBox();
    expect(hero).not.toBeNull();
    expect(ordinary).not.toBeNull();
    expect(hero?.height ?? 0).toBeGreaterThan((ordinary?.height ?? 0) * 1.2);

    /* And every row under it carries the same weight as every other, so
     * nothing competes with the gold one. */
    const heights: number[] = [];
    for (const row of [
      create,
      page.getByTestId('menu-settings'),
      page.getByTestId('menu-leaderboard'),
    ]) {
      const box = await row.boundingBox();
      heights.push(box?.height ?? 0);
    }
    /* Within a few pixels: a title that wraps to two lines on one row and
     * not on another is a two-pixel difference, not a second weight. */
    for (const height of heights) expect(Math.abs(height - (heights[0] ?? 0))).toBeLessThan(5);
  });

  test('prints the game its own line where there is room for it', async ({ page }, info) => {
    /*
     * Not on a phone held sideways. 390 px of height has no room for the
     * wordmark, and the slogan on its own still took its share of the row:
     * it squeezed the banner onto three lines and pushed the hotbar off the
     * bottom. `CLAUDE.md` §3 says redesign rather than shrink, so on a short
     * screen the game signs itself on the title screen instead.
     */
    await openMenu(page);
    const short = (info.project.use.viewport?.height ?? 0) < 420;
    /* Visibility, not text: the line stays in the markup and is hidden by a
     * media query, which is what "not on a short screen" has to mean. */
    /* Scoped to the menu: the boot card signs the game with the same line,
     * and it can still be leaving while the menu arrives. */
    const slogan = page.getByTestId('home-screen').getByText('Slow is smooth. Smooth is fast.');
    if (short) {
      await expect(slogan).toBeHidden();
      return;
    }
    await expect(slogan).toBeVisible();
  });

  test('is whole at every playing size', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await openMenu(page);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `docs/screens/menu/home-${info.project.name}.jpg` });
    expect(errors).toEqual([]);
  });
});
