import { describe, expect, it } from 'vitest';
import {
  CHORES,
  ECONOMY,
  HOME_TIERS,
  homeTier,
  INTERACTIONS,
  weeklyRentForHome,
} from '@roomate/content';
import { createClock } from '../clock/clock.js';
import type { HouseholdState, InteractionEffects } from '../interact/interact.js';
import {
  applyInteractionToHousehold,
  chargeRentThrough,
  choreForInteraction,
  createHousehold,
  daysUntilRent,
  grimySanityDrain,
  isRentDay,
  nextRentDay,
  stepHousehold,
} from './household.js';

const washUp: InteractionEffects = {
  interactionId: 'sink-wash-up',
  actorId: 'p1',
  objectId: 'sink',
  verb: 'wash',
  durationMinutes: 20,
  needDeltas: { sanity: -2 },
  moneyDelta: 0,
  cleanlinessDelta: 14,
  anim: 'scrub',
  isChore: true,
};

describe('rent', () => {
  it('falls due every lease week', () => {
    expect(isRentDay(ECONOMY.rentEveryDays)).toBe(true);
    expect(isRentDay(ECONOMY.rentEveryDays * 2)).toBe(true);
    expect(isRentDay(1)).toBe(false);
    expect(isRentDay(0)).toBe(false);
  });

  it('counts down to the next rent day', () => {
    expect(nextRentDay(1)).toBe(ECONOMY.rentEveryDays);
    expect(daysUntilRent(createClock(ECONOMY.rentEveryDays - 2, 9))).toBe(2);
    expect(daysUntilRent(createClock(ECONOMY.rentEveryDays, 9))).toBe(0);
  });

  it('charges exactly once, however many times the day is stepped', () => {
    const start = { ...createHousehold(), balance: ECONOMY.rentAmount * 2 };
    const first = chargeRentThrough(start, ECONOMY.rentEveryDays);
    expect(first.household.balance).toBe(ECONOMY.rentAmount);
    expect(first.events).toHaveLength(1);

    const again = chargeRentThrough(first.household, ECONOMY.rentEveryDays);
    expect(again.household.balance).toBe(first.household.balance);
    expect(again.events).toEqual([]);
  });

  it('puts a late fee on the notice when the jar is short, and does not settle the day', () => {
    const broke = { ...createHousehold(), balance: 10 };
    const missed = chargeRentThrough(broke, ECONOMY.rentEveryDays);
    /* On the notice, not out of the jar: a household that cannot find the
       rent is exactly the one a subtraction would take below nothing. */
    expect(missed.household.balance).toBe(10);
    expect(missed.household.lateFeesMinor).toBe(ECONOMY.lateFee);
    expect(missed.household.rentPaidThroughDay).toBe(0);
    expect(missed.events[0]?.kind).toBe('rent-missed');
  });

  it('catches up a skipped rent day when several days pass at once', () => {
    const rich = { ...createHousehold(), balance: ECONOMY.rentAmount * 3 };
    const caught = chargeRentThrough(rich, ECONOMY.rentEveryDays * 2);
    expect(caught.events).toHaveLength(2);
    expect(caught.household.balance).toBe(ECONOMY.rentAmount);
  });

  it('takes the rent when a step rolls the clock onto rent day', () => {
    const before = { ...createHousehold(), balance: ECONOMY.rentAmount + 500 };
    const step = stepHousehold(
      before,
      1,
      1,
      createClock(ECONOMY.rentEveryDays, 0),
      ECONOMY.rentEveryDays - 1,
    );
    expect(step.household.balance).toBe(500);
    expect(step.events.some((e) => e.kind === 'rent-paid')).toBe(true);
  });

  it('warns the day before rent, with written copy', () => {
    const step = stepHousehold(
      createHousehold(),
      1,
      1,
      createClock(ECONOMY.rentEveryDays - 1, 0),
      ECONOMY.rentEveryDays - 2,
    );
    const due = step.events.find((e) => e.kind === 'rent-due');
    expect(due?.text.length).toBeGreaterThan(0);
  });
});

describe('the state of the flat', () => {
  it('gets dirtier the more raccoons live in it', () => {
    const one = stepHousehold(createHousehold(), 4, 1, createClock(1, 13), 1).household;
    const four = stepHousehold(createHousehold(), 4, 4, createClock(1, 13), 1).household;
    expect(four.cleanliness).toBeLessThan(one.cleanliness);
    expect(one.cleanliness).toBeCloseTo(
      ECONOMY.startCleanliness - ECONOMY.cleanlinessDropPerOccupantHour * 4,
      6,
    );
  });

  it('never falls below zero', () => {
    const grim = stepHousehold(createHousehold(), 500, 4, createClock(1, 13), 1).household;
    expect(grim.cleanliness).toBe(ECONOMY.cleanlinessMin);
  });

  it('says so once, as it crosses messy and then grimy', () => {
    const messy = { ...createHousehold(), cleanliness: ECONOMY.messyBelow + 0.2 };
    const first = stepHousehold(messy, 1, 1, createClock(1, 13), 1);
    expect(first.events.some((e) => e.kind === 'flat-messy')).toBe(true);
    const second = stepHousehold(first.household, 1, 1, createClock(1, 14), 1);
    expect(second.events.some((e) => e.kind === 'flat-messy')).toBe(false);

    const nearlyGrim = { ...createHousehold(), cleanliness: ECONOMY.grimyBelow + 0.2 };
    const grim = stepHousehold(nearlyGrim, 1, 1, createClock(1, 13), 1);
    expect(grim.events.some((e) => e.kind === 'flat-grimy')).toBe(true);
  });

  it('costs everyone sanity once it is grim', () => {
    expect(grimySanityDrain(createHousehold())).toBe(0);
    expect(grimySanityDrain({ ...createHousehold(), cleanliness: 1 })).toBe(
      ECONOMY.grimySanityPerHour,
    );
  });
});

describe('chores', () => {
  it('knows which chore an interaction counts as', () => {
    expect(choreForInteraction('sink-wash-up')?.id).toBe('dishes');
    expect(choreForInteraction('tv-watch')).toBeUndefined();
  });

  it('pays the reward, cleans the flat and counts the chore', () => {
    const after = applyInteractionToHousehold(createHousehold(), washUp);
    const dishes = CHORES.find((c) => c.id === 'dishes');
    expect(after.choresDone).toBe(1);
    expect(after.cleanliness).toBe(ECONOMY.startCleanliness + 14);
    expect(after.balance).toBe(ECONOMY.startBalance + (dishes?.reward ?? 0));
  });

  it('spends money on an interaction that costs some', () => {
    const after = applyInteractionToHousehold(createHousehold(), {
      ...washUp,
      interactionId: 'cook-meal',
      isChore: false,
      moneyDelta: -6,
      cleanlinessDelta: -8,
    });
    expect(after.balance).toBe(ECONOMY.startBalance - 6);
    expect(after.choresDone).toBe(0);
  });
});

/**
 * The week has to be winnable, and only by working. These two tests are the
 * guard on that: if a tuning change makes rent unpayable, or makes chores
 * enough on their own, one of them goes red.
 */
describe('a playable week', () => {
  function effectsFor(id: string): InteractionEffects {
    const def = INTERACTIONS.find((i) => i.id === id);
    if (!def) throw new Error(`no interaction ${id}`);
    return {
      interactionId: def.id,
      actorId: 'p1',
      objectId: 'test',
      verb: def.verb,
      durationMinutes: def.durationMinutes,
      needDeltas: def.needDeltas,
      moneyDelta: def.moneyDelta,
      cleanlinessDelta: def.cleanlinessDelta,
      anim: def.anim,
      isChore: def.chore === true,
    };
  }

  /** A day of the given interactions, then whatever rent that day asks for. */
  function liveWeek(dailyIds: readonly string[]): HouseholdState {
    let household = createHousehold();
    for (let day = 1; day <= ECONOMY.rentEveryDays; day += 1) {
      for (const id of dailyIds) {
        household = applyInteractionToHousehold(household, effectsFor(id));
      }
      household = chargeRentThrough(household, day).household;
    }
    return household;
  }

  it('closes when the player works a gig a day and eats', () => {
    const worked = liveWeek(['laptop-freelance', 'sink-wash-up', 'cook-meal', 'make-coffee']);
    expect(worked.rentPaidThroughDay).toBe(ECONOMY.rentEveryDays);
    expect(worked.balance).toBeGreaterThan(0);
  });

  it('does not close on chores alone, however many are done', () => {
    const everyChore = [
      'sink-wash-up',
      'bins-out',
      'tidy-surfaces',
      'laundry-wash',
      'laundry-dry',
      'laundry-fold',
    ];
    const grind = liveWeek(everyChore);
    expect(grind.rentPaidThroughDay).toBe(0);
    expect(grind.balance).toBeLessThan(ECONOMY.rentAmount);
  });

  it('pays enough from one gig that a week of them clears the rent', () => {
    const gig = INTERACTIONS.find((i) => i.id === 'laptop-freelance');
    expect(gig?.moneyDelta).toBeGreaterThan(0);
    expect((gig?.moneyDelta ?? 0) * ECONOMY.rentEveryDays).toBeGreaterThan(ECONOMY.rentAmount);
  });
});

describe('rent by tier', () => {
  it('charges each tier its own weekly rent, never one figure for every home', () => {
    for (const tier of HOME_TIERS) {
      const home = { ...createHousehold(tier.weeklyMinor), balance: tier.weeklyMinor * 2 };
      expect(home.rentMinor).toBe(tier.weeklyMinor);
      const paid = chargeRentThrough(home, ECONOMY.rentEveryDays);
      expect(paid.household.balance, tier.id).toBe(tier.weeklyMinor);
      expect(paid.events[0]?.moneyDelta, tier.id).toBe(-tier.weeklyMinor);
    }
  });

  it('misses the studio rent only when the jar cannot cover the studio rent', () => {
    const studio = homeTier('studio').weeklyMinor;
    const enough = { ...createHousehold(studio), balance: studio };
    expect(chargeRentThrough(enough, ECONOMY.rentEveryDays).events[0]?.kind).toBe('rent-paid');
    const penthouse = homeTier('penthouse').weeklyMinor;
    const short = { ...createHousehold(penthouse), balance: studio };
    expect(chargeRentThrough(short, ECONOMY.rentEveryDays).events[0]?.kind).toBe('rent-missed');
  });

  it('knows the weekly rent of each home it can be in', () => {
    expect(weeklyRentForHome('flat-3b')).toBe(homeTier('shared-flat').weeklyMinor);
    expect(weeklyRentForHome('tern-house-12a')).toBe(homeTier('studio').weeklyMinor);
    expect(weeklyRentForHome('glasshouse')).toBe(homeTier('family-house').weeklyMinor);
    expect(weeklyRentForHome('larkhill-duplex-ground')).toBe(homeTier('duplex').weeklyMinor);
  });
});
