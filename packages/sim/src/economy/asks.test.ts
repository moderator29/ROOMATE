import { describe, expect, it } from 'vitest';
import { bondScore, ROOMMATE_ASKS } from '@roomate/content';
import { askAnswers, askReply, roommateAskToday } from './asks.js';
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

describe('an answered ask gets a line back and moves the bond', () => {
  it("thanks for a paid ask and huffs at a refusal, from the roommate's own book", () => {
    const thanks = askReply('freeloader', 3, true);
    const huff = askReply('freeloader', 3, false);
    expect(ROOMMATE_ASKS.byRoommate.freeloader.thanks).toContain(thanks);
    expect(ROOMMATE_ASKS.byRoommate.freeloader.huff).toContain(huff);
    expect(askReply('landlord', 3, true)).toBeNull();
  });

  it('counts paid, declined and lapsed asks by who asked', () => {
    const answered: MoneyRequest[] = [
      { ...pending('freeloader'), status: 'paid' },
      { ...pending('freeloader'), status: 'declined' },
      { ...pending('freeloader'), status: 'expired' },
      { ...pending('boss'), status: 'paid' },
    ];
    expect(askAnswers(answered, 'freeloader')).toEqual({ paid: 1, turnedDown: 2 });
  });

  it('a paid ask warms the bond and a refused one cools it', () => {
    const base = {
      kind: 'roommate' as const,
      daysShared: 3,
      choresDone: 3,
      cleanliness: 70,
      tidiness: 0.5,
      snacksStolen: 0,
    };
    expect(bondScore({ ...base, asksPaid: 2 })).toBeGreaterThan(bondScore(base));
    expect(bondScore({ ...base, asksTurnedDown: 2 })).toBeLessThan(bondScore(base));
  });
});
