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
import { expect, test, type Locator, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane34-gallery';
const FIRST = 'ph-sofa-02';
const SECOND = 'ph-sofa-01';
/** Conditionally approved, and its file needs an account: pictures only. */
const NO_FILE = 'veh-sf-futuristic-suv-b312a1';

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

/** A close crop of one part, at the device's own pixel density. */
async function crop(page: Page, part: Locator, name: string): Promise<void> {
  await part.first().screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 72 });
  await page.waitForTimeout(50);
}

test.describe('asset gallery', () => {
  test.setTimeout(180_000);

  // Playwright wants a destructured first argument even when no fixture is used.
  // eslint-disable-next-line no-empty-pattern
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name.includes('upright'), 'the gallery is a landscape tool');
    mkdirSync(OUT, { recursive: true });
  });

  test('the list, with the category tree and the pipeline', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto('/assets.html');
    await expect(page.getByTestId('asset-grid')).toBeVisible();
    await expect(page.getByTestId(`card-${FIRST}`)).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: `${OUT}/list-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });

    await page.getByRole('button', { name: 'Unfold Furniture and household objects' }).click();
    await page.getByRole('button', { name: /^Sofas/ }).click();
    await page.getByTestId('toggle-filters').click();
    await expect(page.getByTestId(`card-${SECOND}`)).toBeVisible();
    await expect(page.getByTestId('card-veh-sf-futuristic-suv-b312a1')).toHaveCount(0);
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `${OUT}/list-filtered-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    await crop(page, page.getByTestId(`card-${FIRST}`), `crop-card-${testInfo.project.name}`);
    await crop(
      page,
      page.getByRole('navigation', { name: 'Status pipeline' }),
      `crop-pipeline-${testInfo.project.name}`,
    );

    await page.getByRole('searchbox').fill('nothing is called this');
    await expect(page.getByText('No candidates here yet')).toBeVisible();
    await page.screenshot({
      path: `${OUT}/state-empty-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    expect(errors).toEqual([]);
  });

  test('a register that does not load says so and offers a retry', async ({ page }, testInfo) => {
    let fail = true;
    await page.route('**/__gallery/register.json', async (route) => {
      if (fail) await route.fulfill({ status: 500, body: 'broken' });
      else await route.continue();
    });
    await page.goto('/assets.html');
    await expect(page.getByRole('heading', { name: 'The register did not load' })).toBeVisible();
    await page.screenshot({
      path: `${OUT}/state-failed-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    fail = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByTestId('asset-grid')).toBeVisible();
  });

  test('the inspection panel shows the real model', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto(`/assets.html#asset=${FIRST}`);
    await expect(page.getByTestId('inspector')).toBeVisible();
    await modelsReady(page, 1);
    await page.screenshot({
      path: `${OUT}/inspect-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });

    await page.getByTestId('toggle-scale').click();
    await page.getByTestId('view-side').click();
    // A mouse left on the key would photograph its hover state, not its chosen one.
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${OUT}/inspect-scale-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });

    await page.getByTestId('toggle-scale').click();
    await page.getByTestId('toggle-wireframe').click();
    await page.getByTestId('view-three-quarter').click();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${OUT}/inspect-wireframe-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    await crop(
      page,
      page.locator('[data-viewer-state="ready"]'),
      `crop-viewer-${testInfo.project.name}`,
    );

    await page.getByText('Move it along').scrollIntoViewIfNeeded();
    await page.getByText('Reject', { exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${OUT}/inspect-decision-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    expect(errors).toEqual([]);
  });

  test('a candidate with pictures but no file says why, and shows the pictures', async ({
    page,
  }, testInfo) => {
    const errors = watch(page);
    await page.goto(`/assets.html#asset=${NO_FILE}`);
    await expect(page.getByTestId('inspector')).toBeVisible();
    await expect(page.getByTestId('no-file')).toHaveText('File not fetched: needs an account');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Next picture' }).click();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `${OUT}/inspect-no-file-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });

    await page.getByText('Conditions', { exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${OUT}/inspect-conditional-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    expect(errors).toEqual([]);
  });

  test('the material pass, beside the model as scanned', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto(`/assets.html#asset=${FIRST}`);
    await modelsReady(page, 1);
    await page.getByTestId('toggle-split').click();
    await modelsReady(page, 2);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${OUT}/inspect-material-pass-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    await crop(
      page,
      page.getByTestId('split-stage'),
      `crop-material-pass-${testInfo.project.name}`,
    );
    expect(errors).toEqual([]);
  });

  test('decisions waiting: one screen for the main coordinator', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto('/assets.html#view=decisions');
    await expect(page.getByTestId('decisions')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: `${OUT}/decisions-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    await crop(
      page,
      page.getByTestId('decisions').locator('li').first(),
      `crop-decision-${testInfo.project.name}`,
    );
    expect(errors).toEqual([]);
  });

  test('what needs the founder: account-only and paid, with price', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto('/assets.html#view=founder');
    await expect(page.getByTestId('founder-view')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: `${OUT}/founder-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    await page.getByRole('heading', { name: /Paid, with price/ }).scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: `${OUT}/founder-paid-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    expect(errors).toEqual([]);
  });

  test('a candidate whose file is not in the cache shows pictures and the fetch command', async ({
    page,
  }, testInfo) => {
    // A fresh checkout: the model is not in git, so the dev server has nothing to serve.
    await page.route(`**/__gallery/candidates/${SECOND}/*.glb`, (route) =>
      route.fulfill({ status: 404, body: 'not found' }),
    );
    await page.goto(`/assets.html#asset=${SECOND}`);
    await expect(page.getByTestId('fetch-hint')).toContainText(`pnpm assets:fetch ${SECOND}`);
    await expect(page.getByTestId('no-file')).toHaveText('File not in the local cache');
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: `${OUT}/inspect-not-cached-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
  });

  test('the register is read behind a loading state', async ({ page }, testInfo) => {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/__gallery/register.json', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/assets.html');
    await expect(page.getByText('Reading the register')).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `${OUT}/state-loading-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    release();
    await expect(page.getByTestId('asset-grid')).toBeVisible();
  });

  test('two candidates side by side, cameras linked', async ({ page }, testInfo) => {
    const errors = watch(page);
    await page.goto(`/assets.html#compare=${FIRST},${SECOND}&view=compare`);
    await expect(page.getByTestId('compare')).toBeVisible();
    await modelsReady(page, 2);
    await page.screenshot({
      path: `${OUT}/compare-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });

    // Turn the first; the second must follow.
    const canvas = page.locator('[data-viewer-state="ready"] canvas').first();
    const box = await canvas.boundingBox();
    if (box === null) throw new Error('The first viewer has no canvas.');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height / 2 - 10, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${OUT}/compare-turned-${testInfo.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
    });
    expect(errors).toEqual([]);
  });
});
