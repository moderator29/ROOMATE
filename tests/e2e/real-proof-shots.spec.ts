/**
 * The proof block, photographed for the founder (docs/REAL-CITY.md).
 *
 * Downtown's avenue and its signage corner, from the pavement and from a
 * low chase camera, by day, at golden hour and at night. It uses the same
 * dev-only instruments as `city-shots.spec.ts`: `?at=` stands the raccoon
 * on the street, `&view=street&face=` puts the camera behind him, `&hour=`
 * holds the clock. Nothing is staged.
 *
 * `REAL_SHOTS=day` or `REAL_SHOTS=day:corner` narrows a run.
 * No frame rate is claimed: this machine renders in software.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { PROOF_VANTAGES } from '../../apps/client/src/world/city/vantages.ts';

const OUT = 'docs/screens/real-proof';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

const HOURS = [
  { name: 'day', hour: 11 },
  { name: 'golden', hour: 18.4 },
  { name: 'night', hour: 21.5 },
] as const;

function wanted(hour: string, vantage: string): boolean {
  const ask = process.env['REAL_SHOTS'];
  if (ask === undefined || ask === '') return true;
  return ask.split(',').some((one) => {
    const [h, v] = one.split(':');
    return h === hour && (v === undefined || v === vantage);
  });
}

test('The proof block', async ({ page }, info) => {
  test.setTimeout(1_800_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  let shots = 0;
  let warm = false;
  for (const when of HOURS) {
    for (const vantage of PROOF_VANTAGES) {
      if (!wanted(when.name, vantage.name)) continue;
      const camera = vantage.view === 'street' ? `&view=street&face=${vantage.face}` : '';
      await page.goto(`/?at=${vantage.at}&debug=1${camera}&hour=${when.hour}#play`);
      await page.waitForSelector('canvas', { timeout: 120_000 });
      await expect
        .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
          timeout: 60_000,
        })
        .toBe('mainland/riverside/market-row');
      /* The first visit fetches and decodes every model; later ones are cached. */
      await page.waitForTimeout(warm ? 20_000 : 60_000);
      warm = true;
      await page.screenshot({
        path: `${OUT}/${when.name}-${vantage.name}-${size}.jpg`,
        type: 'jpeg',
        quality: 80,
        scale: 'css',
      });
      shots += 1;
    }
  }
  expect(shots).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
