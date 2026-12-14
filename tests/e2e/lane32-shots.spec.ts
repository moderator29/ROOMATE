/**
 * The review pages for Lane 32's recommendations, photographed.
 *
 * Every project in `playwright.config.ts` is one of the playing sizes, so one
 * run writes all four, with a close crop of the part that matters beside
 * each. These are for finding our own defects, not proof a screen exists.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Locator, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane32-recs';

test.skip(({ viewport }) => (viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function shoot(page: Page, dir: string, name: string, project: string): Promise<void> {
  await mkdir(`${OUT}/${dir}`, { recursive: true });
  await page.waitForTimeout(700);
  await page.screenshot({
    path: `${OUT}/${dir}/${name}-${project}.jpg`,
    type: 'jpeg',
    quality: 72,
  });
}

async function crop(part: Locator, dir: string, name: string, project: string): Promise<void> {
  await part.screenshot({
    path: `${OUT}/${dir}/${name}-crop-${project}.jpg`,
    type: 'jpeg',
    quality: 72,
  });
}

test('W-13: the plan, the key and the place panel in each standing', async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors = watch(page);
  const size = info.project.name;

  await page.goto('/?recs=w13&lock=mend');
  await expect(page.getByTestId('standing-board')).toBeVisible({ timeout: 60_000 });
  await shoot(page, 'w13-map', 'city-all', size);
  await crop(page.getByTestId('standing-legend'), 'w13-map', 'key', size);

  /* Planned: seen, read, and never offered. */
  await page.getByTestId('pin-Lampside').click();
  await expect(page.getByTestId('standing-note')).toBeVisible();
  await expect(page.getByTestId('standing-go')).toHaveCount(0);
  await shoot(page, 'w13-map', 'planned-lampside', size);
  await crop(page.getByTestId('place-detail'), 'w13-map', 'planned-panel', size);

  /* Open: the one light key. */
  await page.getByTestId('standing-back').click();
  await page.getByTestId('zoom-row').click();
  await page.getByTestId('pin-Market hall').click();
  await expect(page.getByTestId('standing-go')).toBeVisible();
  await shoot(page, 'w13-map', 'open-market-hall', size);
  await page.getByTestId('standing-go').click();
  await shoot(page, 'w13-map', 'open-going', size);

  /* Locked: says what opens it. */
  await page.getByTestId('pin-The Mend').click();
  await expect(page.getByTestId('standing-how')).toBeVisible();
  await expect(page.getByTestId('standing-go')).toHaveCount(0);
  await shoot(page, 'w13-map', 'locked-mend', size);
  await crop(page.getByTestId('place-detail'), 'w13-map', 'locked-panel', size);

  /* The list narrowed by the key, and a shut door with no way in to name. */
  await page.getByTestId('standing-back').click();
  await page.getByTestId('standing-filter-locked').click();
  await shoot(page, 'w13-map', 'filter-locked', size);
  await page.getByTestId('row-Flat 3A').click();
  await expect(page.getByTestId('standing-note')).toBeVisible();
  await expect(page.getByTestId('standing-how')).toHaveCount(0);
  await shoot(page, 'w13-map', 'locked-flat-3a', size);

  expect(errors).toEqual([]);
});
