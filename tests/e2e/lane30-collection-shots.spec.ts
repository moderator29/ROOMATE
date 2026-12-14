/**
 * Every collection model, photographed in the developer studio.
 *
 * The founder's directive asks that a vehicle be inspected "from multiple
 * angles before recommending anything", and the coordinator asks for close
 * crops of wheels, lights, glass, interior and paint. This shoots each model
 * from the quarter at every playing size, and from every other view at the
 * desktop size, into `docs/screens/lane30-vehicles/studio-*`, and writes
 * what each one costs to draw beside them. The frames are for finding
 * defects; nothing here asserts that a picture is good.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/lane30-vehicles';
const MODELS = ['halcyra-solace', 'sabrecut-rapier', 'nippa-biscuit'] as const;
const CLOSE = ['wheel', 'lamp', 'tail', 'glass', 'interior'] as const;
const AROUND = ['front', 'rear', 'left', 'right', 'rear-quarter', 'top'] as const;

async function open(page: Page, query: string): Promise<{ triangles: number; drawCalls: number }> {
  await page.goto(`/collection.html?${query}`);
  await page.waitForSelector('[data-testid=collection-harness] canvas', { timeout: 120_000 });
  await expect
    .poll(async () => page.evaluate(() => document.body.dataset['triangles'] ?? ''), {
      timeout: 60_000,
    })
    .not.toBe('');
  await page.waitForTimeout(1500);
  return page.evaluate(() => ({
    triangles: Number(document.body.dataset['triangles']),
    drawCalls: Number(document.body.dataset['drawCalls']),
  }));
}

test.skip(({ viewport }) => (viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');

test('the collection in the studio', async ({ page }) => {
  test.setTimeout(900_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(viewport.width)}x${String(viewport.height)}`;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await mkdir(OUT, { recursive: true });

  const costs: Record<string, { triangles: number; drawCalls: number }> = {};
  for (const model of MODELS) {
    costs[`${model} hero`] = await open(page, `model=${model}&view=quarter`);
    await page.screenshot({
      path: `${OUT}/studio-${model}-quarter-${size}.jpg`,
      type: 'jpeg',
      quality: 84,
    });
    if (viewport.width < 1400) continue;
    for (const view of [...AROUND, ...CLOSE]) {
      await open(page, `model=${model}&view=${view}`);
      await page.screenshot({
        path: `${OUT}/studio-${model}-${view}-${size}.jpg`,
        type: 'jpeg',
        quality: 84,
      });
    }
    costs[`${model} near`] = await open(page, `model=${model}&view=quarter&tier=near`);
    await page.screenshot({
      path: `${OUT}/studio-${model}-quarter-near-${size}.jpg`,
      type: 'jpeg',
      quality: 84,
    });
  }
  costs['showroom'] = await open(page, 'at=showroom');
  await page.screenshot({ path: `${OUT}/studio-showroom-${size}.jpg`, type: 'jpeg', quality: 84 });

  await writeFile(`${OUT}/studio-costs-${size}.json`, `${JSON.stringify(costs, null, 2)}\n`);
  expect(errors, errors.join('\n')).toEqual([]);
});
