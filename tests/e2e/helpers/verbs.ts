import type { Page } from '@playwright/test';

/**
 * Opens the list of everything there is to do from the main key. A tap does
 * the one thing the key names; the list is a hold, or a right click.
 */
export async function openVerbs(page: Page): Promise<void> {
  await page.getByTestId('action-button').dispatchEvent('contextmenu', {}, { timeout: 30_000 });
}
