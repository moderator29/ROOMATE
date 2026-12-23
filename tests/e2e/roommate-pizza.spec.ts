/**
 * The roommate comes for his pizza, in normal play.
 *
 * Nothing is staged: the raccoon walks to the fridge and takes somebody
 * else's food, as a player would, until the roommate notices. Whether he
 * notices is `roommateCatches` in `packages/sim` on the seeded roll; this
 * proves the scene opens in the flat when he does, with three numbered
 * answers that move the needs, and that answering it closes it.
 *
 * Runs against the dev server, because `?debug=1` is what tells the walk
 * where the raccoon is standing.
 */

import { expect, test, type Page } from '@playwright/test';
import { walkLeg } from './helpers/walk.ts';
import { openVerbs } from './helpers/verbs.ts';

const FRIDGE_AT = { x: 9.1, z: 1.5 };
const TO_THE_KITCHEN = [{ x: 3.2, z: 1.8 }, { x: 6.0, z: 1.8 }, { x: 9.0, z: 1.8 }, FRIDGE_AT];

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(
      JSON.stringify({
        name: 'Proof',
        characterId: 'boss',
        settings: { muted: true },
        welcome: { done: [], skipped: true },
        coached: true,
      }),
    )})`,
  );
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(3_000);
}

/** Take food from the fridge once. True if the verb was there to take. */
async function raid(page: Page): Promise<boolean> {
  await openVerbs(page);
  await page.waitForTimeout(700);
  const take = page.locator('[data-testid="verb-sheet"] button', { hasText: 'Take Food' });
  if ((await take.count()) === 0) {
    await page.keyboard.press('Escape');
    return false;
  }
  await take.first().dispatchEvent('click');
  await page.waitForTimeout(2_500);
  return true;
}

test('taking his food brings the roommate into the kitchen', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'Proved once, at the main size.');
  test.setTimeout(900_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await openFlat(page);
  for (const corner of TO_THE_KITCHEN) await walkLeg(page, corner, 30);

  const scene = page.getByTestId('confrontation');
  for (let attempt = 0; attempt < 12 && (await scene.count()) === 0; attempt += 1) {
    if (!(await raid(page))) await walkLeg(page, FRIDGE_AT, 20);
  }

  await expect(scene).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('confrontation-line')).toContainText('This pizza was mine');
  await expect(page.getByTestId('confrontation-choice-give-it-back')).toBeVisible();
  await expect(page.getByTestId('confrontation-choice-share-it')).toBeVisible();
  await expect(page.getByTestId('confrontation-choice-ignore-him')).toBeVisible();
  // One thing at a time: the phrase menu and the action prompt are put away.
  await expect(page.getByTestId('pair-chips')).toHaveCount(0);
  await expect(page.getByTestId('action-button')).toHaveCount(0);
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screens/journey/roommate-844x390.jpg' });

  await page.getByTestId('confrontation-choice-share-it').click();
  await expect(page.getByTestId('confrontation-done')).toBeVisible();
  await page.getByTestId('confrontation-done').click();
  await expect(scene).toHaveCount(0);
  expect(errors, errors.join('\n')).toEqual([]);
});
