/**
 * Screenshots of each raccoon from the dev viewer, for comparison against the
 * approved T-pose images in docs/refs/characters/.
 *
 * This spec inspects the *models*, which do not change with viewport size, so
 * it runs on one project only. The five-size rule in CLAUDE.md section 3
 * applies to the game screens, whose layout does change; those are shot in
 * screens.spec.ts.
 */

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const CHARACTERS = ['boss', 'billpayer', 'freeloader'] as const;
const ANGLES = ['front', 'side', 'back'] as const;
const CLIPS = ['idle', 'walk', 'run'] as const;

const OUT = 'docs/screens/characters';
const SHOT_PROJECT = 'desktop';

test.describe('character viewer', () => {
  // Three GLBs rendering through swiftshader in parallel; the default 30s is
  // not enough for the decode plus nine settle-and-shoot cycles.
  test.setTimeout(180_000);

  for (const character of CHARACTERS) {
    test(`${character} renders from every angle and plays every clip`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== SHOT_PROJECT, 'model shots are viewport-independent');

      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(e.message));

      mkdirSync(OUT, { recursive: true });
      await page.goto(`/?viewer&character=${character}`);
      await expect(page.getByTestId('viewer-controls')).toBeVisible();

      // Give the GLB and its texture time to decode before the first shot.
      await page.waitForTimeout(3500);

      // Stop the turntable first. While it spins the angle buttons do nothing
      // visible, and every shot lands on whatever yaw the clock happened to be
      // at, which is how the first proof pack ended up mislabelled.
      const spin = page.getByTestId('toggle-spin');
      await expect(spin).toHaveText('Turning');
      await spin.click();
      await expect(spin).toHaveText('Still');

      for (const angle of ANGLES) {
        await page.getByTestId(`angle-${angle}`).click();
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${OUT}/${character}-${angle}.png` });
      }

      // Back to the front before the clips, or every clip shot is a back view.
      await page.getByTestId('angle-front').click();
      await page.waitForTimeout(400);

      for (const clip of CLIPS) {
        await page.getByTestId(`clip-${clip}`).click();
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${OUT}/${character}-${clip}.png` });
      }

      expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    });
  }
});
