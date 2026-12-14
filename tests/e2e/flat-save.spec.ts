/**
 * The flat's day survives a reload (Lane 9 review R-21).
 *
 * The clock lived only in memory, so a reload put the day back to its
 * start: a player could reload his way past rent, and shop hours came out
 * wrong. The household (the jar, rent paid through, late fees) and the
 * needs went with it — and with every screen that closed. Now the day is
 * saved under `roomate.flat.v1` and the flat starts from it.
 *
 * Phone only: it is a rule, and a rule is the same code at every size.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: { muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
};

/** Day 6, half past nine at night, rent paid through day 6, an odd jar. */
const SAVED_DAY = {
  clock: { day: 6, minuteOfDay: 21 * 60 + 30 },
  household: {
    balance: 41_700,
    cleanliness: 55,
    rentPaidThroughDay: 6,
    choresDone: 3,
    lateFeesMinor: 0,
  },
  needs: { hunger: 40, energy: 35, hygiene: 60, social: 50, sanity: 55 },
};

async function openFlat(page: Page): Promise<void> {
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

test('the flat starts from the saved day, and keeps it across a reload', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a rule, checked once');
  test.setTimeout(240_000);
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) {
       window.sessionStorage.setItem('seeded', '1');
       window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
       window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(JSON.stringify(SAVED_DAY))});
     }`,
  );

  await openFlat(page);
  const clock = page.getByTestId('clock-pill');
  await expect(clock).toContainText('Day 6');
  await expect(clock).toContainText('21:3');
  await expect(page.getByTestId('flat-coins')).toContainText('417');

  /* Let the save catch up with the running day, then reload: no re-seed. */
  await page.waitForTimeout(3_000);
  await page.reload();
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 120_000 });
  await expect(clock).toContainText('Day 6');
  await expect(clock).toContainText(/21:[3-5]\d/);

  const saved = await page.evaluate(() => window.localStorage.getItem('roomate.flat.v1'));
  expect(saved).not.toBeNull();
  const day = JSON.parse(saved ?? '{}') as typeof SAVED_DAY;
  expect(day.household.rentPaidThroughDay).toBe(6);
  expect(day.clock.day).toBe(6);
});
