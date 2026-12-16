import { describe, expect, it } from 'vitest';
import { COMEDY_BITS, EVICTION, FLAT_HOLD, bitById } from '@roomate/content';
import { createClock, type SimClock } from '../clock/clock.js';
import { createFlatMemory } from '../ai/memory.js';
import { bitFits, createComedyDirector } from './director.js';
import { castBit } from './cast.js';
import { createRng } from '../core/rng.js';
import {
  applyToHold,
  createFlatHold,
  fitBought,
  flatCritical,
  flatFacts,
  holdScene,
  playerLeft,
  playerUsed,
  emptiesBin,
  stepFlatHold,
  type FlatHold,
} from './hold.js';
import { createNeeds } from '../needs/needs.js';
import type { ResolvedRipple } from './scene.js';

const SEED = 'BCDF';
const NOTHING: ResolvedRipple = {
  needs: [],
  bonds: [],
  grudges: [],
  fondness: [],
  cleanliness: 0,
  patience: 0,
  buys: [],
  cooks: [],
  scars: [],
  clearScars: [],
  nicknames: [],
};

/** The held flat from move-in to a given hour, with one player in it. */
function livedUntil(day: number, hour: number): { hold: FlatHold; clock: SimClock } {
  const start = createClock();
  const clock = { day, minuteOfDay: hour * 60 };
  return { hold: stepFlatHold(createFlatHold(start.day), start, clock, ['p1']), clock };
}

function fires(bitId: string, hold: FlatHold, clock: SimClock): boolean {
  const def = bitById(bitId);
  if (def === undefined) throw new Error(`${bitId} is a bit`);
  const scene = holdScene(
    hold,
    clock,
    [{ id: 'p1', character: 'gymbro' }],
    flatFacts(hold, clock, SEED),
  );
  if (!bitFits(def, scene, createFlatMemory(), createComedyDirector(1))) return false;
  return castBit(def, scene, createRng(1)).casting !== null;
}

describe('the held flat', () => {
  it('moves in with food in the fridge and the milk in it', () => {
    const hold = createFlatHold(1);
    const facts = flatFacts(hold, createClock(), SEED);
    expect(facts).toEqual(expect.arrayContaining(['labelled-food', 'milk-in', 'pizza-in']));
  });

  it('keeps the flatmates on their own routines: fed by day, peckish and up late', () => {
    const { hold } = livedUntil(2, 1);
    expect(hold.needs.freeloader?.hunger).toBeLessThan(60);
    expect(hold.needs.freeloader?.energy).toBeLessThan(50);
    expect(hold.needs.boss?.hunger).toBeGreaterThan(40);
  });

  it('has the three night bits ready by the small hours of a real night', () => {
    const { hold, clock } = livedUntil(2, 1);
    expect(fires('midnight-thief', hold, clock)).toBe(true);
    expect(fires('midnight-chef', hold, clock)).toBe(true);
    expect(fires('wrong-bedroom', hold, clock)).toBe(true);
  });

  it('gets messier with living, and fills the bin until bin day', () => {
    const fresh = createFlatHold(1);
    const { hold, clock } = livedUntil(3, 20);
    expect(hold.household.cleanliness).toBeLessThan(fresh.household.cleanliness);
    expect(flatFacts(hold, clock, SEED)).toContain('bin-full');
    const binDay = 7 + FLAT_HOLD.binDay;
    const after = stepFlatHold(
      hold,
      clock,
      { day: binDay, minuteOfDay: FLAT_HOLD.binHour * 60 + 30 },
      ['p1'],
    );
    expect(after.binHours).toBeLessThan(FLAT_HOLD.binFullAfterHours);
  });

  it('calls rent day and the day of a notice critical', () => {
    const hold = createFlatHold(1);
    expect(flatCritical(hold, { day: 7, minuteOfDay: 600 })).toBe(true);
    expect(flatCritical(hold, { day: 8, minuteOfDay: 600 })).toBe(false);
    expect(
      flatCritical(
        { ...hold, landlord: { ...hold.landlord, servedDay: 9 } },
        { day: 9, minuteOfDay: 60 },
      ),
    ).toBe(true);
  });

  it('takes the whole ripple: needs, bonds, grudges, patience, the flat and the bin', () => {
    const { hold } = livedUntil(3, 12);
    const after = applyToHold(
      hold,
      {
        ...NOTHING,
        needs: [
          { who: 'freeloader', deltas: { hunger: 10 } },
          { who: 'p1', deltas: { sanity: -5 } },
        ],
        bonds: [{ who: 'billpayer', toward: 'freeloader', warmth: -5, trust: -5 }],
        grudges: [{ who: 'billpayer', about: 'freeloader' }],
        fondness: [{ who: 'boss', about: 'p1' }],
        cleanliness: 10,
        patience: -500,
      },
      3,
      'd3-720-x',
    );
    expect(after.needs.freeloader?.hunger).toBeCloseTo(
      Math.min(100, (hold.needs.freeloader?.hunger ?? 0) + 10),
    );
    expect(after.needs.p1?.sanity).toBeLessThan(100);
    expect(after.relationships.billpayer?.[0]?.withId).toBe('freeloader');
    expect(after.grievances.billpayer).toHaveLength(1);
    expect(after.fondness.boss).toHaveLength(1);
    expect(after.landlord.patience).toBe(EVICTION.patienceMin);
    expect(after.household.cleanliness).toBeGreaterThan(hold.household.cleanliness);
    expect(after.binHours).toBe(0);
  });
});

describe('the lock on the fridge', () => {
  it('goes on the flat only when the purse really bought it', () => {
    const hold = createFlatHold(1);
    expect(fitBought(hold, []).fittings).toEqual([]);
    expect(fitBought(hold, ['fresh-milk']).fittings).toEqual([]);
    const locked = fitBought(hold, ['fridge-lock']);
    expect(locked.fittings).toEqual(['fridge-lock']);
    expect(fitBought(locked, ['fridge-lock']).fittings).toEqual(['fridge-lock']);
  });

  it('turns the next midnight raid into the combination', () => {
    const { hold, clock } = livedUntil(2, 1);
    const locked = fitBought(hold, ['fridge-lock']);
    expect(flatFacts(locked, clock, SEED)).toContain('fridge-locked');
    expect(fires('midnight-thief', locked, clock)).toBe(false);
    expect(fires('the-combination', locked, clock)).toBe(true);
    expect(fires('the-combination', hold, clock)).toBe(false);
    expect(COMEDY_BITS.map((b) => b.id)).toContain('the-combination');
  });
});

describe('the players in the held flat', () => {
  it('run down while they are here, awake', () => {
    const start = { day: 1, minuteOfDay: 8 * 60 };
    const hold = stepFlatHold(createFlatHold(1), start, { day: 1, minuteOfDay: 14 * 60 }, ['p1']);
    const fresh = createNeeds();
    expect(hold.needs.p1?.hunger).toBeLessThan(fresh.hunger - 20);
    expect(hold.needs.p1?.energy).toBeLessThan(fresh.energy);
    expect(hold.needs.p2).toBeUndefined();
  });

  it('puts a player who has gone hungry up for the midnight raid', () => {
    const { hold, clock } = livedUntil(2, 1);
    expect(hold.needs.p1?.hunger).toBeLessThan(60);
    const def = bitById('midnight-thief');
    if (def === undefined) throw new Error('midnight-thief is a bit');
    const scene = holdScene(
      hold,
      clock,
      [{ id: 'p1', character: 'gymbro' }],
      flatFacts(hold, clock, SEED),
    );
    expect(castBit(def, scene, createRng(1)).casting?.cast.culprit).toBe('p1');
  });

  it('take what they use, gated the way the solo game gates it', () => {
    const hungry = {
      ...createFlatHold(1),
      needs: { p1: createNeeds({ hunger: 30, energy: 90 }) },
    };
    expect(playerUsed(hungry, 'p1', 'table', 'eat').needs.p1?.hunger).toBe(60);
    // Too awake to sleep: the bed's gate turns him away and nothing moves.
    expect(playerUsed(hungry, 'p1', 'bed', 'sleep')).toBe(hungry);
    // A verb with nothing behind it changes nothing.
    expect(playerUsed(hungry, 'p1', 'fridge', 'close')).toBe(hungry);
  });

  it('cleans the flat the desk reads when a player does a chore, and empties the bin', () => {
    const grubby = {
      ...createFlatHold(1),
      household: { ...createFlatHold(1).household, cleanliness: 40 },
      binHours: 150,
      needs: { p1: createNeeds() },
    };
    const binned = playerUsed(grubby, 'p1', 'bin-bag', 'tidy');
    expect(binned.household.cleanliness).toBeGreaterThan(40);
    expect(binned.binHours).toBe(0);
    expect(emptiesBin('bins-out')).toBe(true);
    expect(emptiesBin('table-eat')).toBe(false);
  });

  it('forgets a player who has left', () => {
    const hold = { ...createFlatHold(1), needs: { p1: createNeeds(), boss: createNeeds() } };
    expect(Object.keys(playerLeft(hold, 'p1').needs)).toEqual(['boss']);
  });
});
