/**
 * Asks to play together, the way a player at this window would: from the
 * HUD's own chip on a wide one, and from Mates on the phone held upright,
 * where the two rows along the top have no place for it.
 */

import { expect, type Page } from '@playwright/test';

export async function playTogether(page: Page, timeout = 60_000): Promise<void> {
  /* The loading door covers every key until it has opened, slowly on a CPU. */
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 150_000 });
  const view = page.viewportSize();
  if (view !== null && view.height > view.width) {
    await page.getByTestId('phone-key').click({ timeout });
    await page.getByTestId('phone-place-mates').click({ timeout });
    await page.getByTestId('phone-mates-together').click({ timeout });
    await expect(page.getByTestId('phone')).toBeHidden({ timeout });
    return;
  }
  await page.getByTestId('play-together').click({ timeout });
}
