/**
 * The day recap on paper (coordinator, wave 91).
 *
 * The recap is a light sheet over a soft veil, not a dark card on black;
 * Continue is the one gold key and stays pinned on screen however long the
 * day's receipts run, at every playing size.
 */

import { test, expect } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const OUT = 'docs/screens/recap-light';

test('the recap is paper, and Continue is gold and never below the fold', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/?recap=day');
  await expect(page.getByTestId('day-recap')).toBeVisible();
  const onward = page.getByTestId('recap-continue');
  await expect(onward).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('recap-receipts').click();
  await expect(page.getByTestId('recap-ledger')).toBeVisible();
  await page.waitForTimeout(800);

  await expect(onward).toBeInViewport({ ratio: 1 });
  await expect(onward).toHaveCSS('background-color', 'rgb(232, 181, 74)');
  await expect(page.getByTestId('recap-leave')).toBeInViewport({ ratio: 1 });
  await jpegShot(page, `${OUT}/recap-${size}.jpg`);

  /* The receipts scroll inside the jar's own column, and the header stays. */
  const last = page.getByTestId('recap-ledger').locator('li').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('recap-grade')).toBeInViewport({ ratio: 1 });
  await expect(onward).toBeInViewport({ ratio: 1 });
  await jpegShot(page, `${OUT}/receipts-${size}.jpg`);
  expect(errors).toEqual([]);
});
