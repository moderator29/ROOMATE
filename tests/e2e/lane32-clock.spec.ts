/**
 * The sim clock survives a reload, and a booked night with it (W-09).
 *
 * The save is seeded on day six at a quarter past eight in the evening, the
 * way the game itself writes it, so the test does not have to sit through
 * five sim days to have something worth keeping.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { seedLife } from './laneQ-seed.ts';

declare global {
  interface Window {
    __roomateClock?: {
      readonly bookNights: (id: string, nights: number) => boolean;
      readonly standing: (id: string) => 'upcoming' | 'active' | 'lapsed' | null;
      readonly reading: () => { readonly day: number; readonly minuteOfDay: number };
    };
  }
}

const OUT = 'docs/screens/lane32-recs/w09-clock';
const KEY = 'roomate.simclock.v1';

async function seedClock(page: Page): Promise<void> {
  await page.addInitScript(
    `if (window.localStorage.getItem('${KEY}') === null) {` +
      `window.localStorage.setItem('${KEY}', JSON.stringify({` +
      `clock: { day: 6, minuteOfDay: 20 * 60 + 15, savedAtMs: Date.now() }, holds: [] }));` +
      `}`,
  );
}

async function minuteOnPill(page: Page): Promise<number> {
  const text = (await page.getByTestId('clock-pill').innerText()).replace(/\s+/g, ' ');
  const match = /(\d{2}):(\d{2})/.exec(text);
  if (match === null) throw new Error(`no time on the clock pill: ${text}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

test('the evening is still the evening after a reload, and the room is still booked', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await seedLife(page);
  await seedClock(page);

  await page.goto('/?debug=1#play');
  const pill = page.getByTestId('clock-pill');
  await expect(pill).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => window.__roomateClock?.reading().day)).toBe(6);
  const before = await minuteOnPill(page);
  expect(before).toBeGreaterThanOrEqual(20 * 60 + 15);
  expect(before).toBeLessThan(22 * 60);

  /* Book tonight, then let the clock move on a little so there is a minute to lose. */
  expect(await page.evaluate(() => window.__roomateClock?.bookNights('room-12', 1))).toBe(true);
  expect(await page.evaluate(() => window.__roomateClock?.standing('room-12'))).toBe('active');
  await expect.poll(() => minuteOnPill(page), { timeout: 30_000 }).toBeGreaterThan(before);
  const left = await minuteOnPill(page);

  await page.reload();
  await expect(pill).toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate(() => window.__roomateClock?.reading().day)).toBe(6);
  const back = await minuteOnPill(page);
  expect(back).toBeGreaterThanOrEqual(left);
  expect(back).toBeLessThan(left + 30);
  expect(await page.evaluate(() => window.__roomateClock?.standing('room-12'))).toBe('active');

  await mkdir(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/evening-after-reload-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});
