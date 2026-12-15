/**
 * Real furniture in every interior: shots at the four playing sizes.
 *
 * Each view seats or lays the raccoon on a piece of the room (`rest=`), so
 * the camera frames that room the way a player sees it. Read beside
 * `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const OUT = process.env['FURNITURE_OUT'] ?? 'docs/screens/furniture';
const JPEG = { type: 'jpeg', quality: 72 } as const;
const VIEWS = (process.env['FURNITURE_VIEWS'] ?? 'flat-living:/?room&debug=1&rest=sofa&anim=sit')
  .split(';')
  .map((pair) => {
    const at = pair.indexOf(':');
    return [pair.slice(0, at), pair.slice(at + 1)] as const;
  });

for (const [name, url] of VIEWS) {
  test(`real furniture: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name === 'phone-upright', 'Upright is only the rotate card.');
    test.setTimeout(240_000);
    await mkdir(OUT, { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    await page.goto(url);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForTimeout(14000);
    await page.screenshot({ path: `${OUT}/${name}-${info.project.name}.jpg`, ...JPEG });
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
