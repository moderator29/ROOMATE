/**
 * Opens the folded list of what there is to do with the roommate in front of
 * the player, if one is there and the list is not already open.
 */

import type { Page } from '@playwright/test';

export async function openPair(page: Page): Promise<void> {
  await page.evaluate(() => {
    const toggle = document.querySelector<HTMLElement>(
      '[data-testid="pair-toggle"][aria-expanded="false"]',
    );
    toggle?.click();
  });
}
