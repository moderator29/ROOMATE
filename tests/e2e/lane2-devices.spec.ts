/**
 * Things that work in Flat 3B: the ceiling fan and the AC.
 *
 * `docs/design/HOMES.md` §16, tests 13 and 14, played the way a player
 * would: walk into the living room, turn the fan up to 3 and see the plate
 * say so; walk into Bedroom A, switch the AC on and down to 22. Then the
 * frames at this size, for looking at, beside the benchmark.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { walkLeg } from './helpers/walk.ts';

const OUT = 'docs/screens/homes';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'billpayer',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

test('the fan and the AC in Flat 3B work', async ({ page }) => {
  test.setTimeout(300_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => window.__roomatePerf !== undefined, null, { timeout: 60_000 });
  await page.waitForTimeout(4000);

  // Into the living room, clear of the sofa and the coffee table.
  await walkLeg(page, { x: 1.8, z: 2.9 });
  await walkLeg(page, { x: 2.0, z: 2.3 });
  await walkLeg(page, { x: 3.4, z: 2.3 });
  await walkLeg(page, { x: 3.7, z: 1.4 });
  const panel = page.getByTestId('device-panel');
  await expect(panel).toHaveAttribute('data-room', 'living', { timeout: 10_000 });
  // One chip until it is asked for: the rows open on a tap.
  const fan = page.getByTestId('device-fan-living');
  await expect(fan).toHaveCount(0);
  await page.getByTestId('comfort-word').click();
  await expect(fan).toHaveAttribute('data-setting', '0');
  const word = page.getByTestId('comfort-word');
  const before = Number(await word.getAttribute('data-felt'));
  for (let i = 0; i < 3; i += 1) await page.getByTestId('device-fan-living-up').click();
  await expect(fan).toHaveAttribute('data-setting', '3');
  await expect(page.getByTestId('device-fan-living-up')).toBeDisabled();
  // The fan at 3 takes three degrees off what the room feels like.
  const after = Number(await word.getAttribute('data-felt'));
  expect(before - after).toBeGreaterThan(2.5);
  await expect(word).not.toHaveAttribute('data-band', 'hot');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/flat3b-fan-${size}.jpg` });

  // Through the hall and the corridor into Bedroom A.
  await walkLeg(page, { x: 1.2, z: 4.4 });
  await walkLeg(page, { x: 1.2, z: 5.5 });
  await walkLeg(page, { x: 2.4, z: 7.2 });
  await expect(panel).toHaveAttribute('data-room', 'bedroom-a', { timeout: 10_000 });
  const ac = page.getByTestId('device-aircon-bedroom-a');
  await expect(ac).toHaveCount(0);
  await page.getByTestId('comfort-word').click();
  await page.getByTestId('device-aircon-bedroom-a-power').click();
  await expect(ac).toHaveAttribute('data-setting', '1');
  await page.getByTestId('device-aircon-bedroom-a-down').click();
  await page.getByTestId('device-aircon-bedroom-a-down').click();
  await expect(ac).toContainText('22°');
  // The room comes down to the setting within a sim hour.
  await expect(page.getByTestId('comfort-word')).toHaveAttribute('data-band', 'just-right', {
    timeout: 120_000,
  });
  await page.screenshot({ path: `${OUT}/flat3b-ac-${size}.jpg` });

  expect(errors, `console errors at ${size}`).toEqual([]);
});
