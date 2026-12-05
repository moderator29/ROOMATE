/**
 * Screenshots of each raccoon from the dev viewer, for comparison against the
 * approved T-pose images in docs/refs/characters/.
 */

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const CHARACTERS = ['boss', 'billpayer', 'freeloader'] as const;
const ANGLES = ['front', 'side', 'back'] as const;
const CLIPS = ['idle', 'walk', 'run'] as const;

const OUT = 'docs/screens/characters';

test.describe('character viewer', () => {
  for (const character of CHARACTERS) {
    test(`${character} renders from every angle and plays every clip`, async ({ page }) => {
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

      for (const angle of ANGLES) {
        await page.getByTestId(`angle-${angle}`).click();
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${OUT}/${character}-${angle}.png` });
      }

      for (const clip of CLIPS) {
        await page.getByTestId(`clip-${clip}`).click();
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${OUT}/${character}-${clip}.png` });
      }

      expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    });
  }
});
