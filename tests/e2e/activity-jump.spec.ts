/**
 * A tandem jump, in normal play, from the desk to the certificate.
 *
 * The player stands at the drop zone's desk in Riverside International's
 * landside hall, opens the card, books and pays, and the jump runs at its
 * slot: briefing, kit-up, the plane, the climb, the door, freefall, the
 * canopy and the landing. The certificate shows only once the session was
 * collected, and the purse is exactly one tandem lighter.
 *
 * `jumppace=4` runs the jump four times faster, because software rendering
 * draws a few frames a second; the phases and the rules are the same.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const OUT = 'docs/screens/activities';
const TANDEM_MINOR = 38_000;
const START_MINOR = 125_000;

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: START_MINOR,
  level: 3,
  xp: 320,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: false },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

test('book a tandem at the desk, jump, land and collect', async ({ page }) => {
  test.setTimeout(1_500_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/?at=airport-skydive&debug=1&hour=10&jumppace=4#play');
  await page.waitForSelector('[data-testid=activity-desk-prompt]', { timeout: 240_000 });
  await page.click('[data-testid=activity-desk-prompt]');
  await expect(page.getByTestId('activity-row-parachute-tandem')).toBeVisible();
  await page.screenshot({ path: `${OUT}/jump-desk-card-${size}.jpg`, type: 'jpeg', quality: 80 });

  await page.click('[data-testid=activity-book-parachute-tandem]');
  /* Paid before anything starts: the purse is lighter by the exact price. */
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (
            JSON.parse(window.localStorage.getItem('roomate.profile.v2') ?? '{}') as {
              coinsMinor?: number;
            }
          ).coinsMinor,
      ),
    )
    .toBe(START_MINOR - TANDEM_MINOR);

  await page.waitForSelector('[data-testid=jump-experience]', { timeout: 600_000 });
  const seen = new Set<string>();
  const phases = ['briefing', 'climb', 'freefall', 'canopy', 'landed'];
  await expect
    .poll(
      async () => {
        const phase = await page.getAttribute('[data-testid=jump-experience]', 'data-phase');
        if (phase !== null && phases.includes(phase) && !seen.has(phase)) {
          seen.add(phase);
          await page.screenshot({
            path: `${OUT}/jump-${phase}-${size}.jpg`,
            type: 'jpeg',
            quality: 80,
          });
        }
        return page.locator('[data-testid=jump-certificate]').count();
      },
      { timeout: 900_000, intervals: [400] },
    )
    .toBe(1);
  await page.screenshot({ path: `${OUT}/jump-certificate-${size}.jpg`, type: 'jpeg', quality: 80 });
  expect([...seen]).toEqual(expect.arrayContaining(['freefall', 'canopy', 'landed']));

  await page.click('[data-testid=jump-done]');
  await expect(page.getByTestId('jump-experience')).toHaveCount(0);
  expect(errors).toEqual([]);
});
