import { describe, expect, it } from 'vitest';
import { ROOMMATE_ASKS } from '@roomate/content';
import { roommateAskToday } from './asks.js';
import type { MoneyRequest } from './banking.js';

const CAST = ['boss', 'billpayer', 'freeloader', 'bosslady'] as const;

function pending(from: string): MoneyRequest {
  return {
    id: 1,
    from,
    to: 'scrapper',
    amountMinor: 100,
    note: '',
    day: 1,
    minuteOfDay: 0,
    status: 'pending',
  };
}

describe('roommates ask the player for money', () => {
  it('is the same ask on every machine for the same seed and day', () => {
    for (let day = 1; day < 30; day += 1) {
      expect(roommateAskToday('flat-3b', day, CAST, 'boss', [])).toEqual(
        roommateAskToday('flat-3b', day, CAST, 'boss', []),
      );
    }
  });

  it('never asks from the raccoon the player is', () => {
    for (let day = 1; day < 200; day += 1) {
      expect(roommateAskToday('flat-3b', day, CAST, 'freeloader', [])?.from).not.toBe('freeloader');
    }
  });

  it('fits the roommate: the Freeloader asks most often', () => {
    const counts: Record<string, number> = {};
    for (let day = 1; day <= 400; day += 1) {
      const ask = roommateAskToday('flat-3b', day, CAST, 'boss', []);
      if (ask !== null) counts[ask.from] = (counts[ask.from] ?? 0) + 1;
    }
    expect(counts.freeloader ?? 0).toBeGreaterThan(counts.billpayer ?? 0);
    expect(counts.freeloader ?? 0).toBeGreaterThan(counts.bosslady ?? 0);
    const notes = ROOMMATE_ASKS.byRoommate.freeloader.asks.map((a) => a.note);
    const one = Array.from({ length: 50 }, (_, i) =>
      roommateAskToday('flat-3b', i + 1, CAST, 'boss', []),
    ).find((ask) => ask?.from === 'freeloader');
    expect(notes).toContain(one?.note);
  });

  it('waits while the player already has enough open asks', () => {
    const open = Array.from({ length: ROOMMATE_ASKS.openMax }, () => pending('boss'));
    for (let day = 1; day < 60; day += 1) {
      expect(roommateAskToday('flat-3b', day, CAST, 'billpayer', open)).toBeNull();
    }
  });
});
