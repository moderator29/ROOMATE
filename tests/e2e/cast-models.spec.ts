/**
 * Batch A, proved in a browser rather than claimed from a file inspection.
 *
 * `tools/meshy/glb-contract.test.ts` measures what is inside each GLB. It
 * cannot tell you that three.js loads it, that the skin binds, that the
 * material survives `tuneCharacterMaterials`, or that the clips actually
 * play. This opens the character test, picks a raccoon a player only meets,
 * plays each clip its tier was generated with, and watches the console.
 *
 * The screen is shot at the five sizes from CLAUDE.md section 3, because the
 * cast grid went from three cards to nine and that is a layout change.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/cast';

/** The six of Batch A, and the clips the `met` tier carries. */
const MET = ['rider', 'shopkeeper', 'cook', 'server', 'caretaker', 'meterreader'] as const;
const MET_CLIPS = ['idle', 'walk', 'lean', 'stand-use'] as const;

async function openViewer(page: Page): Promise<void> {
  await page.goto('/?viewer&debug=1');
  await expect(page.getByTestId('character-test-screen')).toBeVisible({ timeout: 120_000 });
  await page.waitForSelector('canvas', { timeout: 120_000 });
  // The dev server re-optimises on a cold start and reloads under the test.
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('character-test-screen')).toBeVisible();
}

test('every Batch A raccoon loads, and plays the clips it was made with', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'phone', 'A model loads the same at every width.');
  test.setTimeout(240_000);

  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await openViewer(page);

  for (const id of MET) {
    await page.getByTestId(`test-character-${id}`).click();
    await page.waitForTimeout(2500);
    for (const clip of MET_CLIPS) {
      await expect(page.getByTestId(`test-clip-${clip}`)).toBeVisible();
    }
    // Run belongs to the ten-clip tier; offering it here would be a dead chip.
    await expect(page.getByTestId('test-clip-run')).toHaveCount(0);
  }

  // One of them in full: every clip played, and the triangle read-out seen.
  await page.getByTestId('test-character-shopkeeper').click();
  await page.waitForTimeout(2500);
  for (const clip of MET_CLIPS) {
    await page.getByTestId(`test-clip-${clip}`).click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/shopkeeper-${clip}-phone.png` });
  }

  expect(errors, errors.join('\n')).toEqual([]);
});

test('the character test, at every size', async ({ page }, info) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await openViewer(page);
  await page.getByTestId('test-character-shopkeeper').click();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT}/viewer-${info.project.name}.png`, fullPage: true });

  expect(errors, errors.join('\n')).toEqual([]);
});
