/**
 * The founder's showcase in the real game: the 3am kitchen thief.
 *
 * A saved flat at 3:19 on day 2 (the first night the showcase comes round,
 * inside its seeded window) opens straight into it: the player's own
 * raccoon sneaks to the fridge, is caught, and the scene freezes for the
 * five answers. One is chosen, its ending plays, and control comes back:
 * the HUD and the stick return and the flat's clock moves again.
 *
 * Stills of the sneak, the freeze with the sheet, the ending and the
 * handback go to `docs/screens/showcase-3am/`, at every playing size.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: { muted: true, quality: 'low', stickSide: 'left' },
  welcome: { done: [], skipped: true },
  coached: true,
};

/** Day 2, 3:19am: inside the night showcase's window whatever minute the seed drew. */
const SAVED_NIGHT = {
  clock: { day: 2, minuteOfDay: 3 * 60 + 19 },
  household: {
    balance: 60_000,
    cleanliness: 80,
    rentPaidThroughDay: 9,
    choresDone: 2,
    lateFeesMinor: 0,
  },
  needs: { hunger: 50, energy: 40, hygiene: 60, social: 50, sanity: 60 },
};

const OUT = 'docs/screens/showcase-3am';

async function openNight(page: Page): Promise<void> {
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) {
       window.sessionStorage.setItem('seeded', '1');
       window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
       window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(JSON.stringify(SAVED_NIGHT))});
     }`,
  );
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
}

test('the 3am thief fires in play, freezes for the choice, and hands control back', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'portrait only proves the rotate card');
  test.setTimeout(420_000);
  const size = info.project.name;
  await openNight(page);

  const on = page.getByTestId('showcase-on');
  await expect(on).toHaveAttribute('data-phase', 'intro', { timeout: 60_000 });
  await page.waitForTimeout(6_000);
  await jpegShot(page, `${OUT}/${size}-1-sneak.jpg`);

  /* Frozen on the catch: the five answers on the right edge. */
  const sheet = page.getByTestId('comedy-choice');
  await expect(sheet).toBeVisible({ timeout: 180_000 });
  await expect(on).toHaveAttribute('data-phase', 'choosing');
  for (const kind of ['own-it', 'excuse', 'blame', 'run', 'amends']) {
    await expect(page.getByTestId(`comedy-answer-${kind}`)).toBeVisible();
  }
  const clockAtFreeze = await page.getByTestId('clock-pill').textContent();
  await page.waitForTimeout(2_500);
  await jpegShot(page, `${OUT}/${size}-2-freeze.jpg`);

  await page.getByTestId('comedy-answer-excuse').click();
  await expect(sheet).toBeHidden();
  await expect(on).toHaveAttribute('data-phase', 'ending', { timeout: 10_000 });
  await page.waitForTimeout(7_000);
  await jpegShot(page, `${OUT}/${size}-3-ending.jpg`);

  /* The ending plays out and control comes back. */
  await expect(on).toHaveCount(0, { timeout: 180_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* The clock held while the scene played. */
  expect(await page.getByTestId('clock-pill').textContent()).toBe(clockAtFreeze);
  await page.waitForTimeout(2_000);
  await jpegShot(page, `${OUT}/${size}-4-handback.jpg`);
});
