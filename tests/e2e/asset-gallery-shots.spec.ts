/**
 * The Asset Gallery at the four playing sizes: the list, the inspection
 * panel with the real model in the 3D viewer, and the compare view.
 *
 * The gallery is a developer tool served only by `vite dev`, so this spec
 * needs the dev server (the default `webServer`, or `E2E_BASE_URL`). The
 * main coordinator may review on any size, which is why a tool gets the same
 * four shots a game screen does.
 */

import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane34-gallery';
const FIRST = 'ph-sofa-02';
const SECOND = 'ph-sofa-01';

function watch(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Every viewer on the page has its model in, and one more frame has been drawn. */
async function modelsReady(page: Page, count: number): Promise<void> {
  await expect(page.locator('[data-viewer-state="ready"]')).toHaveCount(count, { timeout: 60_000 });
  await page.waitForTimeout(1500);
}

test.describe('asset gallery', () => {
  test.setTimeout(180_000);

  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === 'phone-upright', 'the gallery is a landscape tool');
    mkdirSync(OUT, { recursive: true });
  });

  test('the list, with the category tree and the pipeline', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto('/assets.html');
    await expect(page.getByTestId('asset-grid')).toBeVisible();
    await expect(page.getByTestId(`card-${FIRST}`)).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/list-${testInfo.project.name}.png` });

    await page.getByRole('button', { name: 'Unfold Furniture and household objects' }).click();
    await page.getByRole('button', { name: /^Sofas/ }).click();
    await page.getByRole('button', { name: /^Filters/ }).click();
    await expect(page.getByTestId('asset-grid').locator('li')).toHaveCount(2);
    await page.screenshot({ path: `${OUT}/list-filtered-${testInfo.project.name}.png` });
    expect(errors).toEqual([]);
  });

  test('the inspection panel shows the real model', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto(`/assets.html#asset=${FIRST}`);
    await expect(page.getByTestId('inspector')).toBeVisible();
    await modelsReady(page, 1);
    await page.screenshot({ path: `${OUT}/inspect-${testInfo.project.name}.png` });

    await page.getByRole('button', { name: 'Scale' }).click();
    await page.getByRole('button', { name: 'Side', exact: true }).click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/inspect-scale-${testInfo.project.name}.png` });

    await page.getByRole('button', { name: 'Scale' }).click();
    await page.getByRole('button', { name: 'Wireframe' }).click();
    await page.getByRole('button', { name: 'Angled' }).click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/inspect-wireframe-${testInfo.project.name}.png` });
    expect(errors).toEqual([]);
  });

  test('two candidates side by side, cameras linked', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto(`/assets.html#compare=${FIRST},${SECOND}&view=compare`);
    await expect(page.getByTestId('compare')).toBeVisible();
    await modelsReady(page, 2);
    await page.screenshot({ path: `${OUT}/compare-${testInfo.project.name}.png` });

    // Turn the first; the second must follow.
    const canvas = page.locator('[data-viewer-state="ready"] canvas').first();
    const box = await canvas.boundingBox();
    if (box === null) throw new Error('The first viewer has no canvas.');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2 - 10, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/compare-turned-${testInfo.project.name}.png` });
    expect(errors).toEqual([]);
  });
});
