/**
 * Downtown from the pavement, at the founder's own vantage.
 *
 * His reference frames are a low camera behind a character on the kerb,
 * looking along the street at towers (`docs/design/CITY-LEVEL.md`). This
 * stands the raccoon on the Row with `?at=`, puts the camera there with the
 * dev-only `?debug=1&view=street&face=`, holds the clock with `&hour=`, and
 * photographs each bearing by day, at golden hour and at night. Nothing is
 * staged: the towers, signs, crowd and traffic are the game's own.
 *
 * Where it stands is `CITY_VANTAGES`, each held two metres clear of street
 * furniture by its own test. `CITY_SHOTS` narrows a run: `CITY_SHOTS=day`
 * or `CITY_SHOTS=day:row-west`.
 * No frame rate is claimed: this machine renders in software.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { CITY_VANTAGES } from '../../apps/client/src/world/city/vantages.ts';

const OUT = 'docs/screens/city';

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
  const ask = process.env['CITY_SHOTS'];
  if (ask === undefined || ask === '') return true;
  const [h, v] = ask.split(':');
  return h === hour && (v === undefined || v === vantage);
}

test('Downtown from the pavement', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    /* The game server is not part of a street photograph: run alone, the
       client's reconnect is refused, and that is the only error let pass. */
    const text = message.text();
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  /* A cold start fetches and decodes every model; the first photograph
     would catch the raccoon as his stand-in capsule. Warm the cache first. */
  const [first] = CITY_VANTAGES;
  if (first !== undefined) {
    await page.goto(`/?at=${first.at}&debug=1#play`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForTimeout(40_000);
  }
  let shots = 0;
  for (const when of HOURS) {
    for (const vantage of CITY_VANTAGES) {
      if (!wanted(when.name, vantage.name)) continue;
      const camera = vantage.view === 'street' ? `&view=street&face=${vantage.face}` : '';
      /* The raccoon is the real model in every shot, never the stand-in capsule:
         wait for its file (best effort: a cached file may not be fetched again). */
      const raccoon = page
        .waitForResponse((response) => response.url().includes('/assets/raccoon/'), {
          timeout: 60_000,
        })
        .catch(() => undefined);
      await page.goto(`/?at=${vantage.at}&debug=1${camera}&hour=${when.hour}#play`);
      await page.waitForSelector('canvas', { timeout: 120_000 });
      await expect
        .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
          timeout: 60_000,
        })
        .toBe('mainland/riverside/market-row');
      await raccoon;
      /* The sky, the signs, the crowd and the raccoon's rig stream in. */
      await page.waitForTimeout(18_000);
      await page.screenshot({
        path: `${OUT}/${when.name}-${vantage.name}-${size}.jpg`,
        type: 'jpeg',
        quality: 72,
        scale: 'css',
      });
      shots += 1;
    }
  }
  expect(shots).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
