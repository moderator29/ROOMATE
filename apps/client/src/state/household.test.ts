import { describe, expect, it } from 'vitest';
import { BOND } from '@roomate/content';
import { flatCast, household } from './household.ts';
import type { DaySummary } from './dayRecap.ts';
import type { PlayerStats } from './profile.ts';

const NO_STATS: PlayerStats = {
  daysSurvived: 0,
  choresDone: 0,
  rentPaid: 0,
  snacksStolen: 0,
  coinsEarnedMinor: 0,
};

function day(overrides: Partial<DaySummary> = {}): DaySummary {
  return {
    day: 1,
    score: 70,
    grade: 'B',
    line: 'Fine.',
    choresDone: 4,
    cleanliness: 80,
    balanceStart: 0,
    balanceEnd: 0,
    purseEarned: 0,
    rentPaid: false,
    daysUntilRent: 3,
    lowestNeed: 'energy',
    lowestNeedValue: 40,
    mates: [
      { id: 'boss', name: 'The Boss', doing: 'Working' },
      { id: 'billpayer', name: 'The Bill-Payer', doing: 'Tidying' },
      { id: 'freeloader', name: 'The Freeloader', doing: 'Asleep' },
      { id: 'bosslady', name: 'The Boss Lady', doing: 'Working' },
    ],
    ledger: [],
    ...overrides,
  };
}

describe('the household', () => {
  it('holds every roommate and leaves the player out of it', () => {
    const cast = ['boss', 'billpayer', 'freeloader', 'bosslady'] as const;
    const folk = household([], NO_STATS, 'boss', cast);
    expect(folk.map((f) => f.id)).toEqual(['billpayer', 'freeloader', 'bosslady']);
    expect(household([], NO_STATS, 'landlord', cast)).toHaveLength(4);
  });

  it("names only the flat's own cast, never every roommate the game knows", () => {
    const folk = household(
      [],
      NO_STATS,
      'boss',
      flatCast([{ id: 'boss' }, { id: 'freeloader' }], 'boss'),
    );
    expect(folk.map((f) => f.id)).toEqual(['freeloader']);
  });

  it('starts everybody civil with nothing played', () => {
    for (const folk of household([], NO_STATS, 'landlord')) {
      expect(folk.bond).toBe(BOND.base);
      expect(folk.band.id).toBe('civil');
      expect(folk.daysShared).toBe(0);
    }
  });

  it('counts only the days a roommate was actually seen in', () => {
    const history = [day({ day: 2, mates: [{ id: 'boss', name: 'The Boss', doing: 'Working' }] })];
    const folk = household(history, NO_STATS, 'landlord');
    expect(folk.find((f) => f.id === 'boss')?.daysShared).toBe(1);
    expect(folk.find((f) => f.id === 'freeloader')?.daysShared).toBe(0);
  });

  it('warms up over a clean, worked week and sorts the warmest first', () => {
    const week = [1, 2, 3, 4, 5].map((n) => day({ day: n, choresDone: 4, cleanliness: 95 }));
    const folk = household(week, NO_STATS, 'landlord');
    for (const one of folk) expect(one.bond).toBeGreaterThan(BOND.base);
    expect(folk[0]?.bond).toBeGreaterThanOrEqual(folk[folk.length - 1]?.bond ?? 0);
  });

  it('turns cold on a grim flat and a taste for their snacks', () => {
    const week = [1, 2, 3].map((n) => day({ day: n, choresDone: 0, cleanliness: 12 }));
    const folk = household(week, { ...NO_STATS, snacksStolen: 5 }, 'landlord');
    for (const one of folk) expect(one.bond).toBeLessThan(BOND.base);
  });

  it('says what each one notices first', () => {
    const folk = household([], NO_STATS, 'landlord');
    const focus = new Set(folk.map((one) => one.focus));
    expect(focus.size).toBe(3);
  });
});
