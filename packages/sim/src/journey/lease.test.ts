/**
 * A lease week, played straight through, with nobody helping.
 *
 * The founder's note of 9 December: the landlord has to turn up in a normal
 * run, not behind a flag. A sim day is thirty-six real minutes, so a browser
 * cannot sit through one — this does, at the rules, with nothing seeded. It
 * opens a household the way the flat opens one, rolls the clock day by day
 * through the real `stepHousehold`, and asks on each day whether the
 * landlord is at the door.
 *
 * The answer has to be day seven, the first rent day, with the opening jar
 * short of the rent. If this test ever goes quiet, the eviction notice has
 * stopped being part of the game.
 */

import { describe, expect, it } from 'vitest';
import { ECONOMY } from '@roomate/content';
import { createClock, advanceMinutes, type SimClock } from '../clock/clock.js';
import { createHousehold, stepHousehold } from '../economy/household.js';
import type { HouseholdState } from '../interact/interact.js';
import { chargeArrears, createLandlord, noticeDue, rentArrears, serveNotice } from './eviction.js';

/** The day the landlord first knocked, and what the paper said. */
interface Knock {
  readonly day: number;
  readonly owedMinor: number;
}

/**
 * Live `days` sim days in a flat where nobody earns anything.
 *
 * One `stepHousehold` per day, exactly as the loop in the client does it:
 * the same function, the same rollover rule, the same arrears.
 */
function playUntouched(days: number): readonly Knock[] {
  let household: HouseholdState = createHousehold();
  let landlord = createLandlord();
  let clock: SimClock = createClock();
  const knocks: Knock[] = [];

  for (let day = 0; day < days; day += 1) {
    const previous = clock;
    clock = advanceMinutes(clock, 24 * 60);
    const step = stepHousehold(household, 24, 4, clock, previous.day);
    household = step.household;

    const arrears = rentArrears(household.rentPaidThroughDay, clock.day);
    landlord = chargeArrears(landlord, arrears);
    const check = noticeDue(landlord, household.rentPaidThroughDay, clock.day);
    if (check.due) {
      landlord = serveNotice(landlord, clock.day);
      knocks.push({ day: clock.day, owedMinor: check.arrears.owedMinor });
    }
  }

  return knocks;
}

describe('a lease nobody pays', () => {
  const knocks = playUntouched(16);

  it('brings the landlord to the door on the first rent day', () => {
    expect(knocks[0]).toEqual({
      day: ECONOMY.rentEveryDays,
      owedMinor: ECONOMY.rentAmount,
    });
  });

  it('never brings him before it', () => {
    expect(knocks.filter((knock) => knock.day < ECONOMY.rentEveryDays)).toEqual([]);
  });

  it('brings him back for the second rent, owing twice', () => {
    const second = knocks.find((knock) => knock.day >= ECONOMY.rentEveryDays * 2);
    expect(second?.owedMinor).toBe(ECONOMY.rentAmount * 2);
  });

  it('does not knock every single day in between', () => {
    expect(knocks.length).toBeLessThan(8);
  });
});

describe('a lease that is paid', () => {
  /**
   * The same sixteen days, with the rent found on each due day. Nobody
   * knocks, which is the other half of the promise: the notice is a
   * consequence, not an event on a timer.
   */
  it('never brings him at all', () => {
    let household: HouseholdState = { ...createHousehold(), balance: ECONOMY.rentAmount * 4 };
    let landlord = createLandlord();
    let clock: SimClock = createClock();
    const knocks: number[] = [];

    for (let day = 0; day < 16; day += 1) {
      const previous = clock;
      clock = advanceMinutes(clock, 24 * 60);
      const step = stepHousehold(household, 24, 4, clock, previous.day);
      household = step.household;
      landlord = chargeArrears(
        landlord,
        rentArrears(household.rentPaidThroughDay, clock.day),
      );
      if (noticeDue(landlord, household.rentPaidThroughDay, clock.day).due) {
        knocks.push(clock.day);
      }
    }

    expect(knocks).toEqual([]);
    expect(household.rentPaidThroughDay).toBeGreaterThanOrEqual(ECONOMY.rentEveryDays * 2);
  });
});
