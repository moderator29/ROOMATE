/**
 * Asks to play together, the way a player at this window would: from the
 * HUD's own chip on a wide one, and from the pause menu held upright, where
 * the two rows along the top have no place for it.
 */

import { expect, type Page } from '@playwright/test';

export async function playTogether(page: Page, timeout = 60_000): Promise<void> {
  const view = page.viewportSize();
  if (view !== null && view.height > view.width) {
    await page.getByTestId('pause-button').click({ timeout });
    await page.getByTestId('pause-together').click({ timeout });
    await expect(page.getByTestId('pause-sheet')).toBeHidden({ timeout });
    return;
  }
  await page.getByTestId('play-together').click({ timeout });
}
