/**
 * The first load stays under 8 MB (CLAUDE.md §9, Lane 9 review R-27).
 *
 * Counted as a phone pays for it: every byte over the wire from opening the
 * game to standing on the street outside the flat — the opening, the flat,
 * the walk down and Market Row. Other districts stream in later and are not
 * part of the first load.
 *
 * It measures a production build, never the dev server (whose unbundled
 * modules say nothing about what ships): set E2E_BASE_URL to a
 * `vite preview` of `pnpm build:client`, as CI does. A preview serves files
 * uncompressed, so the figure is an upper bound on what a phone downloads.
 */

import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk';
import { takeWay } from './helpers/go';
import { throughTheDoor } from './helpers/frontDoor.ts';

const BUDGET_BYTES = 8 * 1024 * 1024;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
  level: 1,
  xp: 0,
  settings: { muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

const PLACE = {
  thirdFloor: 'mainland/riverside/market-row/block-a/number-14/f3',
  groundFloor: 'mainland/riverside/market-row/block-a/number-14/f0',
  street: 'mainland/riverside/market-row',
} as const;

const WHERE = {
  stairThird: { x: 5.1, z: 3.3 },
  streetDoor: { x: 13.4, z: 1.2 },
} as const;

async function take(page: Page, portalId: string, arrives: string): Promise<void> {
  await takeWay(page, portalId, 30_000);
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 30_000,
    })
    .toBe(arrives);
}

const isPreview = (process.env['E2E_BASE_URL'] ?? '') !== '' && process.env['E2E_BUILD'] === '1';

test('the opening, the flat and its street come in under 8 MB', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a budget, measured once');
  test.skip(!isPreview, 'measures a production build: set E2E_BASE_URL and E2E_BUILD=1');
  test.setTimeout(600_000);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  let bytes = 0;
  const biggest: { url: string; size: number }[] = [];
  const urls = new Map<string, string>();
  cdp.on('Network.responseReceived', (event) => {
    urls.set(event.requestId, event.response.url);
  });
  cdp.on('Network.loadingFinished', (event) => {
    bytes += event.encodedDataLength;
    biggest.push({ url: urls.get(event.requestId) ?? '?', size: event.encodedDataLength });
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  /* `?debug=1` only publishes the position the walk helper steers by. */
  await page.goto('/?debug=1');
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 60_000 });
  await throughTheDoor(page);
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 120_000 });
  await page.waitForLoadState('networkidle');

  await take(page, 'flat-out', PLACE.thirdFloor);
  await walkTo(page, WHERE.stairThird, 0.8, 90);
  await take(page, 'third-stair-down', PLACE.groundFloor);
  await walkTo(page, WHERE.streetDoor, 0.8, 90);
  await take(page, 'ground-street', PLACE.street);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(3_000);

  const top = biggest
    .sort((a, b) => b.size - a.size)
    .slice(0, 8)
    .map((one) => `${(one.size / 1024).toFixed(0)} KB ${new URL(one.url).pathname}`)
    .join('\n');
  await info.attach('first-load', {
    body: `${(bytes / 1024 / 1024).toFixed(2)} MB\n${top}`,
    contentType: 'text/plain',
  });
  expect(
    bytes,
    `first load was ${(bytes / 1024 / 1024).toFixed(2)} MB; largest:\n${top}`,
  ).toBeLessThan(BUDGET_BYTES);
});
