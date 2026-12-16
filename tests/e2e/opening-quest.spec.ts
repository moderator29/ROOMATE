/**
 * The first thing the game asks a player to do, tested in a browser.
 *
 * "Meet the Roomates" has shipped broken three times — a counter nothing
 * incremented, a proximity rule that finished the quest before the player
 * moved, and a flat whose only awake roommate was asleep at the start hour —
 * and not one of those would have been caught by anything in CI. This walks
 * the real flat in a real browser and presses the real button.
 *
 * Phone only, deliberately. The flat is the heaviest thing the client loads
 * and the quest is the same code at every size; running it five times would
 * buy nothing but minutes and flakes.
 */

import { test, expect, type Page } from '@playwright/test';

/** A player who has been through creation and turned the tour off. */
const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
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
 * Press Say Hello the moment it is offered.
 *
 * `dispatchEvent` rather than `click`: a roommate walks while the player
 * stands still, so Playwright's stability check can lose the button between
 * deciding to click it and clicking it. The event is what the button
 * listens for, and this is the one place in the suite where the target is
 * allowed to move under the pointer.
 */
async function sayHello(page: Page, budgetMs: number): Promise<boolean> {
  const until = Date.now() + budgetMs;
  while (Date.now() < until) {
    const button = page.getByTestId('greet-button');
    if ((await button.count()) > 0) {
      const pressed = await button
        .first()
        .dispatchEvent('click')
        .then(
          () => true,
          () => false,
        );
      if (pressed) return true;
    }
    await page.waitForTimeout(200);
  }
  return false;
}

test('saying hello moves the opening quest', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  test.setTimeout(180_000);

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  // A string, not a function: these specs run under the Node types, where
  // `window` does not exist, and the browser is the only one that needs it.
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );

  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });

  const card = page.getByTestId('quest-card');
  await expect(card).toContainText('Meet the Roommates');
  // Nobody met yet: the counted chip ("2 of 3", UI-278) has not moved off nought.
  await expect(card).not.toContainText(/[1-9] of \d/);

  // The demo promise: somebody is within saying-hello range of where a new
  // player lands, and they are awake when the flat opens.
  expect(await sayHello(page, 30_000), 'nobody was greetable in the first thirty seconds').toBe(
    true,
  );

  await expect(card).toContainText(/1 of \d/, { timeout: 10_000 });
  expect(errors, errors.join('\n')).toEqual([]);
});
