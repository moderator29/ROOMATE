/**
 * The rides the films are shot from, in their harnesses: the train
 * (`/rail.html?view=ride`) and the flight (`/cabin.html?view=ride`). Each is
 * opened at its key beats, held, checked for the moment it should be in,
 * and shot at the playing sizes into `docs/screens/flows`.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { shootJpeg } from './helpers/jpeg.ts';

const OUT = 'docs/screens/flows';

/** Character models take their time in a software renderer. */
const SETTLE_MS = 45_000;

const STILLS: readonly {
  readonly name: string;
  readonly url: string;
  readonly harness: string;
  readonly phase: RegExp;
}[] = [
  {
    name: 'train-seat',
    url: '/rail.html?view=ride&at=38&freeze=1&shot=seat',
    harness: 'ride-harness',
    phase: /cruising|departing/,
  },
  {
    name: 'flight-belt',
    url: '/cabin.html?view=ride&beat=clicked&after=0.2&freeze=1&seat=4A',
    harness: 'flight-harness',
    phase: /belting/,
  },
  {
    name: 'flight-cruise',
    url: '/cabin.html?view=ride&beat=service&after=1&freeze=1&shot=cabin&seat=4A',
    harness: 'flight-harness',
    phase: /cruise/,
  },
];

test.describe.configure({ mode: 'serial' });

test('the train and the flight, at their key beats', async ({ page }, info) => {
  test.skip(
    info.project.name === 'phone-upright',
    'A harness, not a layout: the four playing sizes only.',
  );
  test.setTimeout(STILLS.length * (SETTLE_MS + 60_000));
  await mkdir(OUT, { recursive: true });
  for (const still of STILLS) {
    await page.goto(still.url);
    const harness = page.getByTestId(still.harness);
    await expect(harness).toBeVisible({ timeout: 60_000 });
    await expect(harness).toHaveAttribute('data-phase', still.phase, { timeout: 60_000 });
    await page.waitForTimeout(SETTLE_MS);
    await shootJpeg(page, `${OUT}/${still.name}-${info.project.name}.jpg`);
  }
});
