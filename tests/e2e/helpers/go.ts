/**
 * Taking a way out, the way a player does: the door has to be in reach, and
 * then it is one row in the Go sheet behind the key at the end of the bar.
 *
 * The Go key carries the ids of the ways out in reach as `data-ways`, so a
 * spec can wait on "the stair is in reach" without opening the sheet.
 */

import { expect, type Page } from '@playwright/test';

/** Whether this way out is in reach right now. */
export async function inReach(page: Page, portalId: string): Promise<boolean> {
  const ways = await page
    .getByTestId('go-slot')
    .getAttribute('data-ways', { timeout: 1_000 })
    .catch(() => null);
  return (ways ?? '').split(' ').includes(portalId);
}

/** Waits until the way out is in reach, opens Go, and presses its row. */
export async function takeWay(page: Page, portalId: string, timeout = 30_000): Promise<void> {
  await expect.poll(async () => inReach(page, portalId), { timeout }).toBe(true);
  await page.getByTestId('go-key').click();
  const row = page.getByTestId(`portal-${portalId}`);
  await expect(row).toBeVisible();
  await row.click();
}
