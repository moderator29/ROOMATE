/**
 * A hotel night survives a reload (W-09's end-to-end test).
 *
 * The clock itself is saved by Lane 6's `apps/client/src/state/flatSave.ts`
 * and held by its own tests. What is left for this file is the booking: a
 * night paid for at a hotel desk must still be held after the page is
 * reloaded, and must lapse at check-out. There is no hotel to book at yet
 * (Lane 27), so the test is written and skipped; it names the hooks it
 * expects so the lane that builds the desk can switch it on.
 */

import { test, expect } from '@playwright/test';
import { seedLife } from './laneQ-seed.ts';

test.skip(true, 'No hotel exists yet to book a night at (Lane 27). Switch on with the desk.');

test('a booked night is still booked after a reload', async ({ page }) => {
  await seedLife(page);
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('clock-pill')).toBeVisible({ timeout: 60_000 });

  /* At the hotel desk: book one night, paid through the real wallet. */
  await page.getByTestId('hotel-book-night').click();
  await expect(page.getByTestId('hotel-booking')).toContainText('Tonight');

  await page.reload();
  await expect(page.getByTestId('clock-pill')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('hotel-booking')).toContainText('Tonight');
});
