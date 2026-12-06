/**
 * The day the card is made of.
 *
 * The sim is already tested; what is tested here is the join — that the
 * flat's own record of a day becomes facts the sim recognises, and that
 * every line the sim can then produce has words to say it with.
 */

import { describe, expect, it } from 'vitest';
import { ECONOMY, LIGHTS_OUT_KINDS, lightsOutLine } from '@roomate/content';
import { wrapDay } from '@roomate/sim';
import type { DaySummary } from './dayRecap.ts';
import { factsFor, txnsFor, wrapFor } from './lightsOut.ts';

const DAY: DaySummary = {
  day: 3,
  score: 72,
  grade: 'B',
  line: 'A day like most.',
  choresDone: 2,
  cleanliness: 60,
  balanceStart: 4000,
  balanceEnd: 6400,
  purseEarned: 900,
  rentPaid: false,
  daysUntilRent: 4,
  lowestNeed: 'hunger',
  lowestNeedValue: 44,
  mates: [],
  ledger: [
    { minute: 540, label: 'A chore, done', kind: 'chore' as const, amount: 1200 },
    { minute: 900, label: 'Instant noodles', kind: 'household' as const, amount: -300 },
    { minute: 1100, label: 'Rent', kind: 'rent' as const, amount: -500 },
  ],
};

const PROFILE = {
  xp: 400,
  streak: { days: 4, best: 4, lastDay: 3 },
};

describe('the day as the sim reads it', () => {
  it('turns a jar movement into an entry that points the right way', () => {
    const txns = txnsFor(DAY.day, DAY.ledger);
    expect(txns.map((txn) => txn.kind)).toEqual(['earn', 'spend', 'rent']);
    expect(txns.every((txn) => txn.amountMinor > 0)).toBe(true);
    expect(txns.every((txn) => txn.day === DAY.day)).toBe(true);
  });

  it('keeps the running balance in step with the entries', () => {
    const txns = txnsFor(DAY.day, DAY.ledger);
    expect(txns.at(-1)?.balanceAfter).toBe(1200 - 300 - 500);
  });

  it('claims nobody was spoken to, because nothing counts that yet', () => {
    expect(factsFor(DAY, PROFILE, 0, false).friendsSeen).toBe(0);
  });

  it('carries the rent the flat actually charges', () => {
    expect(factsFor(DAY, PROFILE, 0, false).rentMinor).toBe(ECONOMY.rentAmount);
  });
});

describe('the card a day produces', () => {
  it('says what the day did, in the sim’s own order', () => {
    const wrap = wrapFor(DAY, PROFILE, 0, false);
    expect(wrap.day).toBe(3);
    expect(wrap.lines[0]?.kind).toBe('chores');
    expect(wrap.lines.map((line) => line.kind)).toContain('earned');
    expect(wrap.lines.map((line) => line.kind)).toContain('spent');
  });

  it('only mentions a level on the day one was crossed', () => {
    const quiet = wrapFor(DAY, PROFILE, 120, false);
    expect(quiet.lines.map((line) => line.kind)).not.toContain('level');
    const loud = wrapFor(DAY, PROFILE, 120, true);
    expect(loud.lines.map((line) => line.kind)).toContain('level');
  });

  it('has words for every line it can produce', () => {
    for (const kind of LIGHTS_OUT_KINDS) {
      const line = lightsOutLine(kind, {
        amountMinor: 1200,
        count: 2,
        days: 1,
        level: 3,
        note: 'Instant noodles',
      });
      expect(line.length, kind).toBeGreaterThan(0);
    }
  });

  it('is a tight day when the rent is close and the jar is short', () => {
    const tight = wrapDay(
      factsFor(
        { ...DAY, daysUntilRent: 1, balanceEnd: 10 },
        PROFILE,
        0,
        false,
      ),
    );
    expect(tight.mood).toBe('tight');
    expect(tight.lines.map((line) => line.kind)).toContain('rent-short');
  });
});

describe('what the card calls a movement', () => {
  it('READS THE KIND, NOT THE LABEL ON SCREEN', () => {
    /*
     * The rule used to be `line.label === 'Rent'`. A reworded or translated
     * label would then have turned every rent payment into ordinary
     * spending, silently, and changed what this card says to the player.
     * Here the label says something else entirely and the kind still wins.
     */
    const lines = [
      { minute: 1100, label: 'The landlord came round', kind: 'rent' as const, amount: -500 },
    ];
    expect(txnsFor(4, lines)[0]?.kind).toBe('rent');
  });

  it('does not call a movement rent because its label happens to say so', () => {
    const lines = [
      { minute: 1100, label: 'Rent', kind: 'household' as const, amount: -500 },
    ];
    expect(txnsFor(4, lines)[0]?.kind).toBe('spend');
  });

  it('still calls money coming in earned, whatever the kind', () => {
    const lines = [{ minute: 540, label: 'A chore, done', kind: 'chore' as const, amount: 900 }];
    expect(txnsFor(4, lines)[0]?.kind).toBe('earn');
  });
});
