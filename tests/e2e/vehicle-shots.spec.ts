/**
 * One vehicle, photographed from every side.
 *
 * On the founder's required-proof list: "cars must look like complete
 * vehicles from multiple angles, not just from one carefully selected
 * camera angle", and a close crop of a wheel. So this stands a vehicle on
 * the turntable in `apps/client/src/world/transit/VehicleStudio.tsx` and
 * shoots it from the front, the side, the rear, three-quarters and down at
 * the front wheel, which is where a tyre either has a shoulder and a hub or
 * is a grey cylinder.
 *
 * This machine has no GPU and renders in software, so nothing here measures
 * a frame rate. These are pictures, and the geometry behind them is
 * asserted in `apps/client/src/world/transit/fleet.test.ts`.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/vehicles';

const ANGLES = ['front', 'side', 'rear', 'quarter', 'wheel'] as const;

/** One of each silhouette on the Row, so a van is not a car stretched. */
const KINDS = [
  { id: 'hatchback', colour: '%23c86f52' },
  { id: 'van', colour: '%23e4dccb' },
] as const;

function watch(page: Page, errors: string[]): void {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
}

/** Every category, three-quarters on, so the silhouettes can be compared. */
const GALLERY = [
  'bicycle',
  'scooter',
  'motorcycle',
  'compact',
  'hatchback',
  'sedan',
  'family',
  'suv',
  'large-suv',
  'pickup',
  'van',
  'delivery',
  'coach',
  'flagcar',
] as const;

test('every category has its own silhouette', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  watch(page, errors);

  for (const id of GALLERY) {
    await page.goto(`/transit.html?show=vehicle&kind=${id}&angle=quarter`);
    await expect(page.getByTestId('vehicle-studio')).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/gallery-${id}.png` });
  }

  expect(errors).toEqual([]);
});

test('a vehicle holds up from the front, the side, the rear and the wheel', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  watch(page, errors);

  for (const kind of KINDS) {
    for (const angle of ANGLES) {
      await page.goto(
        `/transit.html?show=vehicle&kind=${kind.id}&angle=${angle}&colour=${kind.colour}`,
      );
      await expect(page.getByTestId('vehicle-studio')).toBeVisible();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/${kind.id}-${angle}.png` });
    }
  }

  expect(errors).toEqual([]);
});
