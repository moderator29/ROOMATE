/**
 * The doors open by themselves: stand a raccoon in a doorway and its door
 * is open; stand him in the middle of a room and every door is shut.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/doors';
const JPEG = { type: 'jpeg', quality: 72 } as const;
const PLACE = 'place=mainland/riverside/larkhill/fern-close/number-4/f1';

async function doors(page: Page): Promise<{ hung: number; open: number }> {
  return page.evaluate(() => {
    const stats = (window as unknown as { __roomatePerf: { doorsHung: number; doorsOpen: number } })
      .__roomatePerf;
    return { hung: stats.doorsHung, open: stats.doorsOpen };
  });
}

for (const [name, at, opens] of [
  ['by-the-door', '3.1,5.25', true],
  ['mid-room', '7,7.5', false],
] as const) {
  test(`auto doors: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name === 'phone-upright', 'Upright is only the rotate card.');
    test.setTimeout(180_000);
    await mkdir(OUT, { recursive: true });
    await page.goto(`/?room&debug=1&${PLACE}&at=${at}`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await expect.poll(async () => (await doors(page)).hung, { timeout: 60_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(3000);
    const seen = await doors(page);
    await page.screenshot({ path: `${OUT}/larkhill-${name}-${info.project.name}.jpg`, ...JPEG });
    if (opens) expect(seen.open).toBeGreaterThan(0);
    else expect(seen.open).toBe(0);
  });
}
