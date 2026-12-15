import { describe, expect, it } from 'vitest';
import {
  BOND,
  BOND_BANDS,
  bandFor,
  bondScore,
  nextBand,
  strongestGoal,
  type BondInput,
} from './relationships.js';
import { ROOMMATES } from './roommates.js';

const CIVIL: BondInput = {
  kind: 'roommate',
  daysShared: 0,
  choresDone: 0,
  cleanliness: 0,
  snacksStolen: 0,
  tidiness: 0.5,
};

describe('bonds', () => {
  it('starts civil before a day is played', () => {
    expect(bondScore(CIVIL)).toBe(BOND.base);
    expect(bandFor(BOND.base).id).toBe('civil');
  });

  it('bands start at zero and climb', () => {
    expect(BOND_BANDS[0]?.atLeast).toBe(0);
    for (let i = 1; i < BOND_BANDS.length; i += 1) {
      expect(BOND_BANDS[i]?.atLeast).toBeGreaterThan(BOND_BANDS[i - 1]?.atLeast ?? 0);
    }
    expect(nextBand(100)).toBeNull();
    expect(nextBand(0)?.id).toBe('wary');
  });

  it('rewards a worked, clean week and punishes a grim one', () => {
    const good = bondScore({
      ...CIVIL,
      daysShared: 7,
      choresDone: 28,
      cleanliness: 95,
    });
    const bad = bondScore({ ...CIVIL, daysShared: 7, choresDone: 0, cleanliness: 10 });
    expect(good).toBeGreaterThan(BOND.base);
    expect(bad).toBeLessThan(BOND.base);
    expect(good).toBeGreaterThan(bad);
  });

  it('costs more to eat their food than one chore pays', () => {
    const clean = { ...CIVIL, daysShared: 2, choresDone: 2, cleanliness: 70 };
    expect(bondScore({ ...clean, snacksStolen: 6 })).toBeLessThan(bondScore(clean));
  });

  it('never leaves the nought-to-one-hundred range', () => {
    expect(bondScore({ ...CIVIL, daysShared: 3, snacksStolen: 500 })).toBe(0);
    expect(
      bondScore({ ...CIVIL, daysShared: 90, choresDone: 900, cleanliness: 100, tidiness: 1 }),
    ).toBe(100);
  });

  it('holds a neighbour further away than a roommate', () => {
    const shared = { ...CIVIL, daysShared: 5, choresDone: 20, cleanliness: 90 };
    expect(bondScore({ ...shared, kind: 'neighbour' })).toBeLessThan(bondScore(shared));
  });

  it('reads what each roommate cares about most off his own weights', () => {
    const goals = ROOMMATES.map((mate) => strongestGoal(mate.weights));
    expect(goals).toEqual(['work', 'tidy', 'fun', 'tidy']);
  });
});
