/**
 * Your Journey and the landlord, photographed at every playing size.
 *
 * Neither is staged. The card reads the live flat, and the landlord arrives
 * the way he arrives in a game: the clock is wound to the evening before the
 * first rent day with the harness `LifeScreen` already owns, and then the
 * flat is simply played until the day turns. Nothing sets a confrontation,
 * and nothing tells the landlord to knock — the rent goes unpaid out of a
 * jar that was always short of it, and he comes.
 *
 * The rules behind that are proved without a browser in
 * `packages/sim/src/journey/lease.test.ts`, which lives a fortnight in a
 * millisecond. This spec proves the screens.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 32_000,
  xp: 640,
  stats: { daysSurvived: 6, choresDone: 11, rentPaid: 0, snacksStolen: 2 },
  counters: { coinsEarned: 120_000 },
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
}

function sizeOf(page: Page): string {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  return `${String(view.width)}x${String(view.height)}`;
}

test('Your Journey, over the flat', async ({ page }, info) => {
  test.setTimeout(120_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  test.skip(view.height > view.width, 'Upright gets the rotate card.');
  const size = sizeOf(page);

  await seed(page);
  await page.goto('/#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(1_200);

  // The journey lives in the open status card (D-001, 14 December).
  await page.getByTestId('hud-status-toggle').click();
  await page.getByTestId('journey-open').click();
  await expect(page.getByTestId('journey-sheet')).toBeVisible();
  await expect(page.getByTestId('journey-day')).toContainText('/');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `docs/screens/journey/journey-${size}.png` });

  info.annotations.push({ type: 'frame', description: size });
});

test('the landlord arrives when the rent does not', async ({ page }, info) => {
  test.setTimeout(180_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  test.skip(view.height > view.width, 'Upright gets the rotate card.');
  const size = sizeOf(page);

  await seed(page);
  /*
   * Rent day, with the jar as the flat opens it: short of the rent, because
   * that is how a lease starts. The only thing set is the clock, through
   * the harness `LifeScreen` already carries for photographing a Spell —
   * nothing tells the landlord to knock, and no flag turns a confrontation
   * on. He comes because the rent is outstanding, which is the whole rule.
   */
  await page.goto('/?clock=7:09:00#life');
  await expect(page.getByTestId('life-screen')).toBeVisible({ timeout: 30_000 });

  /*
   * Into the flat without reloading. A fresh page would start the clock on
   * day one again, and the day is the point. The pause first: the boot
   * screen finishes on its own clock and sends the shell to the title, and
   * a hash set before that lands would be overwritten by it.
   */
  await page.waitForTimeout(2_500);
  await page.evaluate(() => {
    window.location.hash = '#play';
  });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });

  await expect(page.getByTestId('confrontation')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('eviction-notice')).toBeVisible();
  await expect(page.getByTestId('confrontation-choice-negotiate')).toBeVisible();
  await expect(page.getByTestId('confrontation-choice-hide')).toBeVisible();
  /* The jar opens short of the rent, so paying is offered and refused. */
  await expect(page.getByTestId('confrontation-choice-settle')).toBeDisabled();
  /* One thing at a time: nothing from the room is left floating under him. */
  await expect(page.getByTestId('pair-chips')).toHaveCount(0);
  await expect(page.getByTestId('action-button')).toHaveCount(0);
  /*
   * And the left column with it. The rent card and "Play together" used to
   * stay up through the whole confrontation, with the landlord's art over
   * the card's own text — the second layer the audit of 9 December found.
   * Measured as opacity, because the column is faded rather than unmounted:
   * it has to come back the moment he leaves.
   */
  await expect
    .poll(async () =>
      page.evaluate(
        `getComputedStyle(document.querySelector('[data-testid=hud-strip]').parentElement).opacity`,
      ),
    )
    .toBe('0');
  await expect
    .poll(async () =>
      page.evaluate(`getComputedStyle(document.querySelector('[data-testid=play-net]')).opacity`),
    )
    .toBe('0');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `docs/screens/journey/eviction-${size}.png` });

  /* Answering it is the rest of the flow: the outcome is said to his face. */
  await page.getByTestId('confrontation-choice-negotiate').click();
  await expect(page.getByTestId('confrontation-done')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `docs/screens/journey/eviction-outcome-${size}.png` });

  await page.getByTestId('confrontation-done').click();
  await expect(page.getByTestId('confrontation')).toHaveCount(0);

  info.annotations.push({ type: 'frame', description: size });
});
