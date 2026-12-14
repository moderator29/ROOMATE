/**
 * Every sound zone, heard in the running game.
 *
 * SOUND.md §15: the probe must show one zone at a time, its beds playing,
 * and an interior's district coming through its walls, low-passed. Unit
 * tests prove the rules; this proves the engine plays them, zone by zone,
 * including the zones whose scenes other lanes have not built yet (the ear
 * is put there with the dev-only `?soundZone=`).
 *
 * One test per zone, serial: each opens a software-rendered scene, and
 * several at once starve the timers the engine runs on.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  welcome: { done: [], skipped: true },
  coached: true,
});

/** Declared here: a spec is compiled on its own and does not see the workspace packages. */
interface SoundProbe {
  zone: string | null;
  contextState: string | null;
  zones: {
    zone: string;
    gain: number;
    lowpassHz: number;
    leaving: boolean;
    beds: { sound: string; gain: number }[];
  }[];
  voices: { total: number; cap: number };
  buses: Record<string, number> | null;
}

/** Each zone, and the district it should hear through its walls (null out of doors). */
const ZONES: readonly { readonly id: string; readonly outside: string | null }[] = [
  { id: 'market-row', outside: null },
  { id: 'market-row-side', outside: null },
  { id: 'number-14', outside: 'market-row' },
  { id: 'flat-3b', outside: 'market-row' },
  { id: 'venue', outside: 'market-row' },
  { id: 'the-mend', outside: 'market-row' },
  { id: 'lampside', outside: null },
  { id: 'deep-end', outside: 'lampside' },
  { id: 'thin-air', outside: 'lampside' },
  { id: 'mall-atrium', outside: 'market-row-side' },
  { id: 'tower-lobby', outside: 'market-row-side' },
  { id: 'hotel-lobby', outside: 'market-row-side' },
  { id: 'station-concourse', outside: 'market-row-side' },
  { id: 'station-platform', outside: 'market-row-side' },
  { id: 'train-cabin', outside: 'market-row-side' },
];

async function probe(page: Page): Promise<SoundProbe> {
  await page.waitForFunction('typeof window.__roomateSound === "function"', null, {
    timeout: 30_000,
  });
  return page.evaluate<SoundProbe>('window.__roomateSound()');
}

test.describe.configure({ mode: 'serial' });

test.describe('every sound zone plays', () => {
  test.setTimeout(240_000);

  for (const { id, outside } of ZONES) {
    test(`${id}: its own beds, and its district through the walls`, async ({ page }) => {
      const viewport = page.viewportSize();
      test.skip(
        viewport !== null && viewport.height > viewport.width,
        'The rotate card covers play on an upright phone.',
      );
      await page.addInitScript(
        `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});`,
      );
      await page.goto(`/?debug=1&soundZone=${id}#play`);
      await page.waitForSelector('canvas', { timeout: 180_000 });
      // The tap that unlocks the audio, away from every control.
      await page.mouse.click(5, Math.round((viewport?.height ?? 390) / 2));

      await expect.poll(async () => (await probe(page)).zone, { timeout: 30_000 }).toBe(id);
      await expect
        .poll(
          async () => {
            const here = (await probe(page)).zones.find((zone) => zone.zone === id);
            return here?.beds.filter((bed) => bed.gain > 0).length ?? 0;
          },
          { timeout: 60_000 },
        )
        .toBeGreaterThan(0);

      const sound = await probe(page);
      expect(sound.contextState).toBe('running');
      expect(sound.voices.total).toBeLessThanOrEqual(sound.voices.cap);
      expect(sound.buses?.['ui']).toBe(0);
      const heard = sound.zones.filter((zone) => !zone.leaving);
      if (outside === null) {
        expect(heard.map((zone) => zone.zone)).toEqual([id]);
      } else {
        const through = heard.find((zone) => zone.zone === outside);
        expect(through, `${id} does not hear ${outside}`).toBeDefined();
        expect(through?.gain ?? 1).toBeLessThan(1);
        expect(through?.lowpassHz ?? 20_000).toBeLessThan(20_000);
      }
    });
  }
});
