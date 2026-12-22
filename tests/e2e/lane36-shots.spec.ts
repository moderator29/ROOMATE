/**
 * Lane 36's screens, photographed at every playing size.
 *
 * Asserts only that each screen arrived: the rules live in each screen's own
 * spec. This exists so there is always a current picture of the money, work,
 * life and travel screens, named after the size it was taken at, in
 * `docs/screens/lane36/`, to be laid beside the references.
 *
 * `LANE36_ONLY` narrows a run to one screen (`LANE36_ONLY=jar`), so a lane
 * fixing one screen does not wait for all of them.
 */

import { test, expect, type Page } from '@playwright/test';
import { seedLane36 } from './lane36Fixture.ts';
import { jpegShot } from './helpers/jpegShot.ts';

interface Shot {
  readonly name: string;
  readonly route: string;
  readonly testId: string;
  /** Anything to do once the screen is up, before the picture. */
  readonly then?: (page: Page) => Promise<void>;
  /** A close crop of one tile or row, beside the summary's own crop. */
  readonly tile?: string;
}

/** Sending Coin is shut unless the build opens it (`state/sendCoin.ts`). */
const SENDING = process.env['VITE_SEND_COIN'] === '1';

const SHOTS: readonly Shot[] = [
  { name: 'jar', route: 'jar', testId: 'jar-screen', tile: '[data-testid^="request-"]' },
  { name: 'trail', route: 'trail', testId: 'trail-screen' },
  { name: 'stash', route: 'stash', testId: 'stash-screen' },
  { name: 'papers', route: 'papers', testId: 'papers-screen' },
  ...(SENDING ? [{ name: 'send', route: 'send', testId: 'send-screen' } as const] : []),
  {
    name: 'inventory',
    route: 'inventory',
    testId: 'inventory-screen',
    tile: '[data-testid^="inventory-item-desk-lamp"]',
  },
  {
    name: 'shop',
    route: 'shop',
    testId: 'shop-screen',
    tile: '[data-testid="shop-item-instant-noodles"]',
  },
  { name: 'work', route: 'work', testId: 'work-screen' },
  { name: 'larder', route: 'larder', testId: 'larder-screen' },
  { name: 'life', route: 'life', testId: 'life-screen' },
  { name: 'friends', route: 'friends', testId: 'friends-screen' },
  { name: 'leaderboard', route: 'leaderboard', testId: 'leaderboard-screen' },
  { name: 'events', route: 'events', testId: 'events-screen' },
  { name: 'place', route: 'place', testId: 'place-screen' },
  { name: 'kerb', route: 'kerb', testId: 'kerb-screen' },
  { name: 'forecourt', route: 'forecourt', testId: 'forecourt-screen' },
  { name: 'map', route: 'map', testId: 'map-screen' },
];

const only = process.env['LANE36_ONLY'];

for (const shot of SHOTS) {
  if (only !== undefined && only !== '' && !only.split(',').includes(shot.name)) continue;
  test(`${shot.name}, at this size`, async ({ page }, info) => {
    test.setTimeout(90_000);
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.height > view.width, 'Upright gets the rotate card.');
    const size = `${String(view.width)}x${String(view.height)}`;
    await seedLane36(page);
    await page.goto(`/#${shot.route}`);
    await expect(page.getByTestId(shot.testId)).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(700);
    if (shot.then !== undefined) await shot.then(page);
    await jpegShot(page, `docs/screens/lane36/${shot.name}-${size}.jpg`);
    const summary = page.locator('aside').first();
    if ((await summary.count()) > 0) {
      await jpegShot(page, `docs/screens/lane36/crops/${shot.name}-summary-${size}.jpg`, summary);
    }
    if (shot.tile !== undefined) {
      const tile = page.locator(shot.tile).first();
      await tile.scrollIntoViewIfNeeded();
      // A rendered thumbnail lands a moment after the tile is on screen.
      await page.waitForTimeout(600);
      await jpegShot(page, `docs/screens/lane36/crops/${shot.name}-tile-${size}.jpg`, tile);
    }
    info.annotations.push({ type: 'frame', description: size });
  });
}
