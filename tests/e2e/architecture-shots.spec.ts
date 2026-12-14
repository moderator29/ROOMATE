/**
 * The building kit, by day and by night, at the four playing sizes.
 *
 * Shoots the architecture harness (`/architecture.html`) at every framing and
 * writes what the renderer was asked for beside the pictures: draw calls,
 * triangles, geometries and textures. No frame rate: this machine renders in
 * software, and a frame rate measured on it would be a lie.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { shootJpeg } from './helpers/jpeg.ts';

const OUT = 'docs/screens/architecture';

/** Every framing by day; the homes and the towers again at dusk and at night, lit from inside. */
const DAY = [
  'street',
  'duplex',
  'block',
  'tower',
  'carpark',
  'skyline',
  'aerial',
  'estate',
  'estate-aerial',
  'boss',
  'bungalow',
  'apartments',
  'penthouse',
  'airport',
  'control-tower',
  'duplex-close',
  'boss-close',
  'tower-close',
  'tern-house',
  'tern-lobby',
  'tower-lobby',
] as const;
const SHOTS: readonly { readonly view: string; readonly time: string; readonly hour: number }[] = [
  ...DAY.map((view) => ({ view, time: 'day', hour: 11 })),
  ...['street', 'boss', 'estate', 'bungalow', 'apartments', 'nightlife'].map((view) => ({
    view,
    time: 'dusk',
    hour: 19.6,
  })),
  ...[
    'street',
    'apartments',
    'penthouse',
    'tower',
    'nightlife',
    'nightlife-close',
    'tern-house',
    'tern-lobby',
  ].map((view) => ({
    view,
    time: 'night',
    hour: 21.5,
  })),
];

interface Cost {
  readonly calls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  readonly tiers: { readonly near: number; readonly mid: number; readonly far: number } | null;
}

/** The harness's own hook on `window`, read without importing the client's types. */
type Probe = Window & { __architectureCost?: Cost };

test.describe.configure({ mode: 'serial' });

test('the building kit, every framing, day and night', async ({ page }, info) => {
  test.skip(
    info.project.name === 'phone-upright',
    'A harness, not a layout: the four playing sizes only.',
  );
  test.setTimeout(3_600_000);
  await mkdir(OUT, { recursive: true });
  const costs: Record<string, Cost> = {};

  /* ARCH_VIEWS=a,b reshoots only those framings and leaves the cost file alone. */
  const only = process.env['ARCH_VIEWS']?.split(',');
  for (const shot of SHOTS.filter((s) => only === undefined || only.includes(s.view))) {
    await page.goto(`/architecture.html?view=${shot.view}&hour=${shot.hour}&panel=off`);
    await page.waitForFunction(
      () => (window as Probe).__architectureCost !== undefined,
      undefined,
      { timeout: 120_000 },
    );
    /* Facade maps and the tier plan land over the first second or two. */
    await page.waitForTimeout(3000);
    const cost = await page.evaluate(() => (window as Probe).__architectureCost);
    expect(cost).toBeDefined();
    if (cost !== undefined) costs[`${shot.view}-${shot.time}`] = cost;
    await shootJpeg(page, `${OUT}/${shot.view}-${shot.time}-${info.project.name}.jpg`);
  }
  if (only === undefined)
    await writeFile(`${OUT}/cost-${info.project.name}.json`, `${JSON.stringify(costs, null, 2)}\n`);
});
