/**
 * One save for every Lane 36 shot: one day, one hour, one purse.
 *
 * A player on day 200 at 14:02, with the Jar's ledger from `jarSeed.ts`,
 * a bag with something on every shelf, a little food in the kitchen, and
 * the flat's own save (clock and needs) agreeing with all of it. Every
 * screen reads the same day and the same hour, so no two shots contradict
 * each other (critique A-3).
 */

import type { Page } from '@playwright/test';
import { seed as seedJar } from './jarSeed.ts';

export const FIXTURE_DAY = 200;
/** 14:02, in minutes since midnight. */
export const FIXTURE_MINUTE = 14 * 60 + 2;

const line = (
  id: number,
  itemId: string,
  place: string,
  paid: number,
  count = 1,
): Readonly<Record<string, unknown>> => ({
  id,
  itemId,
  count,
  place,
  acquiredDay: 190,
  paidMinor: paid * 100,
  stacks: count > 1,
});

const THINGS = {
  items: [
    line(1, 'instant-noodles', 'carried', 35, 3),
    line(2, 'good-coffee', 'carried', 70),
    line(3, 'flat-cap', 'worn', 60),
    line(4, 'desk-lamp', 'flat', 180),
    line(5, 'house-plant', 'flat', 140),
    line(6, 'rain-umbrella', 'stored', 45),
    line(7, 'dried-pasta', 'stored', 6, 2),
    line(8, 'instant-noodle-pack', 'stored', 12, 3),
  ],
  nextId: 9,
  placements: [],
};

/** Which cupboard each grocery line is in. */
const LARDER = { places: { '7': 'shelf', '8': 'shelf' }, meals: [], nextMealId: -1 };

/** The flat's own save: the clock and the raccoon's needs, on the same day. */
const FLAT = {
  clock: { day: FIXTURE_DAY, minuteOfDay: FIXTURE_MINUTE },
  household: {
    balance: 79_900,
    cleanliness: 64,
    rentPaidThroughDay: 203,
    choresDone: 6,
    lateFeesMinor: 0,
  },
  needs: { hunger: 64, energy: 58, hygiene: 71, social: 46, sanity: 69 },
};

export async function seedLane36(page: Page): Promise<void> {
  await seedJar(page);
  const put = (key: string, value: unknown): string =>
    `window.localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(value))});`;
  await page.addInitScript(
    put('roomate.things.v1', THINGS) +
      put('roomate.larder.v2', LARDER) +
      put('roomate.flat.v1', FLAT),
  );
}
