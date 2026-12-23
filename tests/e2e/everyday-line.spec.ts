/**
 * Bodies side by side on the everyday bench (`/everyday.html?line=walk`), one
 * picture a line, for a change that touches every raccoon's skin or paws.
 *
 *   EVERYDAY_LINES='walk,run,dance,belted,chop,stir' \
 *     pnpm exec playwright test tests/e2e/everyday-line.spec.ts --project=phone-upright
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const OUT = process.env['EVERYDAY_OUT'] ?? 'docs/screens/everyday';
const LINES = (process.env['EVERYDAY_LINES'] ?? 'walk,run,dance,belted,chop,stir').split(',');

test('bodies side by side', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'a sheet, shot once');
  test.setTimeout(170_000);
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 480 });
  await page.goto(`/everyday.html?line=${LINES[0] ?? 'walk'}`);
  for (const [turn, line] of LINES.entries()) {
    const cooks = line === 'chop' || line === 'stir';
    if (turn > 0) {
      await page.evaluate((id) => {
        window.roomateEveryday?.line(id);
      }, line);
      /* Two frames, so what is asked about next is the new line and not the old. */
      await page.waitForTimeout(500);
    }
    await page.waitForFunction(() => window.roomateEveryday?.ready() === true, null, {
      timeout: 120_000,
      polling: 500,
    });
    await page.evaluate((near) => {
      const bench = window.roomateEveryday;
      if (near) bench?.look([0, 1.25, 4.2], [0, 0.6, 0.2], 17);
      else bench?.look([0, 0.95, 7.5], [0, 0.55, 0], 15);
    }, cooks);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/line-${line}.jpg`, type: 'jpeg', quality: 85 });
  }
  expect(errors).toEqual([]);
});
