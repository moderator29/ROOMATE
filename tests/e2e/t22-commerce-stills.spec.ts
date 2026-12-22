/**
 * Stills of the money screens at the playing sizes, for the commerce lane's
 * own review. Not a test of anything but that each one is drawn.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { seed } from './jarSeed';

const OUT = process.env['STILLS_OUT'] ?? 'docs/screens/t22-commerce/after';

const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 844, height: 390 },
] as const;

const SCREENS = [
  { route: 'jar', testId: 'jar-screen' },
  { route: 'den', testId: 'den-screen' },
  { route: 'shop', testId: 'shop-screen' },
] as const;

for (const { width, height } of SIZES) {
  test(`money screens at ${String(width)}x${String(height)}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-upright', 'Sizes are set here, once.');
    await mkdir(OUT, { recursive: true });
    await page.setViewportSize({ width, height });
    await seed(page);
    for (const { route, testId } of SCREENS) {
      await page.goto(`/#${route}`);
      await expect(page.getByTestId(testId)).toHaveCount(1);
      await expect(page.getByTestId(testId)).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await page.waitForLoadState('networkidle');
      /* Never a picture of a screen still sliding in: wait out every change that ends. */
      await page.waitForFunction(() =>
        document
          .getAnimations()
          .every(
            (one) =>
              one.playState !== 'running' || one.effect?.getComputedTiming().endTime === Infinity,
          ),
      );
      await page.screenshot({
        path: `${OUT}/${route}-${String(width)}x${String(height)}.jpg`,
        type: 'jpeg',
        quality: 88,
      });
    }
  });
}
