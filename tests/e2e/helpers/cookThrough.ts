/**
 * Dinner made without playing for it: the cooking game opened, lit, and
 * walked out of. The larder makes the meal all the same, which is the rule
 * a spec about food is there to rely on.
 */

import { expect, test, type Page } from '@playwright/test';

export async function cookThrough(page: Page): Promise<void> {
  /* The kitchen is a scene: on a software renderer it takes its time, so the test gets it back. */
  test.setTimeout(test.info().timeout + 120_000);
  await page.getByTestId('cooking-start').click({ timeout: 90_000 });
  await page.getByTestId('cooking-pause').click();
  await page.getByTestId('cooking-leave').click();
  await expect(page.getByTestId('cooking-game')).toHaveCount(0);
}
