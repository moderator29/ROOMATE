/**
 * The proof pack for the life lane: every face of the Life screen at the
 * five sizes from CLAUDE.md section 3, phone first.
 *
 * One file per size per face, so a run covers all five and no two projects
 * write to the same path.
 */

import { expect, test, type Page } from '@playwright/test';
import { SCREEN_SIZES } from '../../playwright.config.ts';
import { seedLife } from './laneQ-seed.ts';

function sizeName(width: number): string {
  return SCREEN_SIZES.find((size) => size.width === width)?.name ?? String(width);
}

async function shot(page: Page, name: string, width: number, height: number): Promise<void> {
  await page.screenshot({
    path: `docs/screens/laneQ/${name}-${sizeName(width)}-${String(width)}x${String(height)}.png`,
  });
}

/*
 * Seven screens, each a real navigation that the development server
 * compiles on its first visit. The default thirty seconds is for a test
 * that does one thing; this one does seven, and the failures it produced
 * were all the clock running out part way down the sheet.
 */
test.setTimeout(150_000);

test('the Life screen, every face', async ({ page, viewport }) => {
  const width = viewport?.width ?? 0;
  const height = viewport?.height ?? 0;
  await seedLife(page);

  // Nothing wrong with you: the risk, its causes, and what tonight costs.
  await page.goto('/?clock=5:21#life');
  await expect(page.getByTestId('life-night')).toBeVisible({ timeout: 20_000 });
  await shot(page, 'well', width, height);

  // The warning: a raccoon who has been eating badly and never washing.
  await page.goto('/?life=risk&clock=5:21#life');
  await expect(page.getByTestId('life-risk-band')).toContainText('go down');
  await shot(page, 'warning', width, height);

  // Off-colour: the warning stage, with everything anybody can do about it.
  await page.goto('/?life=ill&clock=5:12#life');
  await expect(page.getByTestId('life-spell')).toBeVisible();
  await shot(page, 'off-colour', width, height);

  // Properly ill, then walked into the Mend: away, and the flat carrying it.
  await page.goto('/?clock=6:13#life');
  await expect(page.getByTestId('life-stage')).toHaveText('Properly ill');
  await shot(page, 'properly-ill', width, height);

  await page.getByTestId('life-do-go-to-mend').click();
  await expect(page.getByTestId('life-burden')).toBeVisible();
  await shot(page, 'at-the-mend', width, height);

  // How it ended.
  await page.goto('/?clock=10:12#life');
  await expect(page.getByTestId('life-ending')).toBeVisible();
  await shot(page, 'mended', width, height);

  // A night out, mid-night.
  await page.getByTestId('life-ending-done').click();
  await page.getByTestId('life-night-company').getByText('Both of them').click();
  await page.getByTestId('life-night-go').click();
  await expect(page.getByTestId('life-stage')).toHaveText('Out');
  await shot(page, 'night-out', width, height);
});
