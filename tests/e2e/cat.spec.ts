/**
 * Tuesday, the Freeloader's cat: the model and its clips, in the flat.
 *
 * `?room&cats` lines the cat up across the living-room rug in six of its
 * clips beside the raccoon, so the founder's "real cat, small, the way it
 * flows" can be judged in one frame at every playing size.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const OUT = 'docs/screens/cat';

test('Tuesday stands in the flat as a real, small cat', async ({ page }, info) => {
  test.setTimeout(300_000);
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?room&cats&focus=4.4,2.8');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(8000);
  await page.screenshot({
    path: `${OUT}/line-up-${info.project.name}.jpg`,
    type: 'jpeg',
    quality: 72,
  });
  const viewport = page.viewportSize();
  if (viewport) {
    const width = Math.round(viewport.width * 0.5);
    const height = Math.round(viewport.height * 0.6);
    await page.screenshot({
      path: `${OUT}/line-up-crop-${info.project.name}.jpg`,
      type: 'jpeg',
      quality: 72,
      clip: {
        x: Math.round((viewport.width - width) / 2),
        y: Math.round((viewport.height - height) / 2),
        width,
        height,
      },
    });
  }
  expect(errors, errors.join('\n')).toEqual([]);
});
