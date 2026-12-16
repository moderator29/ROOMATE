/**
 * A crash is never a blank page (Lane F, the first error-boundary item).
 *
 * `?crash` (dev only) renders a screen that throws. The app-wide boundary
 * must catch it and show the game's own failure screen with Reload and
 * Back, and Back must land on the title.
 */

import { test, expect } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

test('a screen that throws lands on the failure screen, not a blank page', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;

  await page.goto('/?crash=1');
  const screen = page.getByTestId('error-screen');
  await expect(screen).toBeVisible({ timeout: 30_000 });
  await expect(screen).toContainText('The flat tripped over something');
  await expect(page.getByTestId('retry-button')).toBeVisible();
  await jpegShot(page, `docs/screens/model-boundary/app-crash-${size}.jpg`);

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByTestId('error-screen')).toHaveCount(0, { timeout: 30_000 });
  expect(new URL(page.url()).search).toBe('');
});
