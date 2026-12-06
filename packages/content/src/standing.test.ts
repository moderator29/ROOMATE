import { describe, expect, it } from 'vitest';
import { coins } from './money.js';
import {
  RANK_TIERS,
  STANDING_CRITERIA,
  nextTier,
  pointsToNext,
  rankStandings,
  standingScore,
  tierFor,
  tierProgress,
} from './standing.js';

describe('rank tiers', () => {
  it('weights add up to one hundred', () => {
    expect(STANDING_CRITERIA.reduce((sum, c) => sum + c.weight, 0)).toBe(100);
  });

  it('starts at zero and climbs', () => {
    expect(RANK_TIERS[0]?.atLeast).toBe(0);
    for (let i = 1; i < RANK_TIERS.length; i += 1) {
      expect(RANK_TIERS[i]?.atLeast).toBeGreaterThan(RANK_TIERS[i - 1]?.atLeast ?? 0);
    }
  });

  it('scores a nothing week at zero and a full week at one hundred', () => {
    expect(standingScore({ choresDone: 0, coinsEarned: 0, daysSurvived: 0, tidiness: 0 })).toBe(0);
    expect(
      standingScore({
        choresDone: 28,
        coinsEarned: coins(1260),
        daysSurvived: 7,
        tidiness: 100,
      }),
    ).toBe(100);
  });

  it('never scores past one hundred however hard the week was', () => {
    expect(
      standingScore({
        choresDone: 400,
        coinsEarned: coins(99_999),
        daysSurvived: 90,
        tidiness: 400,
      }),
    ).toBe(100);
  });

  it('puts a score in a tier and names the one above', () => {
    expect(tierFor(0).id).toBe('sofa-sleeper');
    expect(tierFor(100).id).toBe('lease-legend');
    expect(nextTier(0)?.id).toBe('spare-key');
    expect(nextTier(100)).toBeNull();
    expect(pointsToNext(100)).toBe(0);
    expect(pointsToNext(10)).toBe(8);
    expect(tierProgress(100)).toBe(1);
    expect(tierProgress(0)).toBe(0);
  });

  it('ranks the flat best first and shares a place on a dead heat', () => {
    const input = { choresDone: 4, coinsEarned: coins(100), daysSurvived: 1, tidiness: 50 };
    const ranked = rankStandings([
      { id: 'boss', name: 'The Boss', you: false, input },
      { id: 'billpayer', name: 'The Bill-Payer', you: false, input },
      {
        id: 'freeloader',
        name: 'The Freeloader',
        you: true,
        input: { choresDone: 20, coinsEarned: coins(900), daysSurvived: 5, tidiness: 80 },
      },
    ]);
    expect(ranked.map((entry) => entry.place)).toEqual([1, 2, 2]);
    expect(ranked[0]?.you).toBe(true);
  });
});
