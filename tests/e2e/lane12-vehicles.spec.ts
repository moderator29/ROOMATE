/**
 * Lane 12's proof at the four playing sizes: the street's traffic in the
 * morning and at night, and the milestone's vehicles — a car, a coupe, a
 * motorbike and a scooter — three-quarters on, with a close crop of a wheel.
 *
 * This machine renders in software: these are pictures, not a frame rate.
 * JPEG, as every shot in `docs/screens` is since 14 December; the desktop
 * size is scaled to 1280 wide afterwards.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/vehicles';

const STREET = [
  { file: 'lane12-street-morning', query: 'hours=8&panel=off' },
  { file: 'lane12-street-night', query: 'hours=21&panel=off' },
] as const;

const STUDIO = [
  { file: 'lane12-sedan', query: 'kind=sedan&angle=quarter' },
  { file: 'lane12-coupe', query: 'kind=coupe&angle=quarter' },
  { file: 'lane12-motorcycle', query: 'kind=motorcycle&angle=quarter' },
  { file: 'lane12-scooter', query: 'kind=scooter&angle=quarter' },
  { file: 'lane12-sedan-wheel', query: 'kind=sedan&angle=wheel' },
] as const;

function watch(page: Page, errors: string[]): void {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
}

test('the street and the milestone vehicles, at this size', async ({ page }) => {
  test.setTimeout(300_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  watch(page, errors);

  for (const shot of STREET) {
    await page.goto(`/transit.html?${shot.query}`);
    await expect(page.locator('canvas')).toBeVisible({ timeout: 90_000 });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/${shot.file}-${size}.jpg`, type: 'jpeg', quality: 82 });
  }
  for (const shot of STUDIO) {
    await page.goto(`/transit.html?show=vehicle&${shot.query}`);
    await expect(page.locator('canvas')).toBeVisible({ timeout: 90_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${OUT}/${shot.file}-${size}.jpg`, type: 'jpeg', quality: 82 });
  }
  expect(errors).toEqual([]);
});
