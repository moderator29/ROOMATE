import { describe, expect, it } from 'vitest';
import { SPLIT_REFUSAL, shareOf, sharesAddUp, splitByWeight, splitEven } from './split.js';

const THREE = ['pebble', 'tinroof', 'hatch'];

describe('splitting evenly', () => {
  it('divides what divides', () => {
    const r = splitEven(900, THREE);
    if (!r.ok) throw new Error(r.reason);
    expect(r.shares.map((s) => s.amountMinor)).toEqual([300, 300, 300]);
  });

  it('NEVER LOSES A COIN ON A SPLIT THAT DOES NOT DIVIDE', () => {
    // 1,001 between three. If the shares do not add back to the total, the
    // flat is quietly short and nobody can see where it went.
    for (let amount = 1; amount <= 400; amount += 1) {
      const r = splitEven(amount * 3 + 1, THREE);
      if (!r.ok) throw new Error(r.reason);
      expect(sharesAddUp(r.shares, r.totalMinor), `broke at ${amount}`).toBe(true);
    }
  });

  it('keeps every share within one coin of every other', () => {
    const r = splitEven(1_001, THREE);
    if (!r.ok) throw new Error(r.reason);
    const amounts = r.shares.map((s) => s.amountMinor);
    expect(Math.max(...amounts) - Math.min(...amounts)).toBeLessThanOrEqual(1);
  });

  it('gives the leftover to the front of the list, the same way every time', () => {
    const first = splitEven(1_001, THREE);
    const again = splitEven(1_001, THREE);
    if (!first.ok || !again.ok) throw new Error('should have split');
    expect(first.shares).toEqual(again.shares);
    expect(first.shares[0]?.amountMinor).toBe(334);
    expect(first.shares[2]?.amountMinor).toBe(333);
  });

  it('refuses a split with nobody in it', () => {
    const r = splitEven(900, []);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe(SPLIT_REFUSAL.nobody);
  });

  it('refuses to split less than one coin each', () => {
    expect(splitEven(2, THREE).ok).toBe(false);
  });

  it('refuses nonsense amounts', () => {
    expect(splitEven(0, THREE).ok).toBe(false);
    expect(splitEven(-90, THREE).ok).toBe(false);
    expect(splitEven(1.5, THREE).ok).toBe(false);
  });
});

describe('splitting by weight', () => {
  it('gives twice the share for twice the weight', () => {
    const r = splitByWeight(900, [
      { username: 'pebble', weight: 2 },
      { username: 'tinroof', weight: 1 },
    ]);
    if (!r.ok) throw new Error(r.reason);
    expect(r.shares.map((s) => s.amountMinor)).toEqual([600, 300]);
  });

  it('still adds up when the weights do not divide', () => {
    const r = splitByWeight(1_000, [
      { username: 'pebble', weight: 1 },
      { username: 'tinroof', weight: 1 },
      { username: 'hatch', weight: 1 },
    ]);
    if (!r.ok) throw new Error(r.reason);
    expect(sharesAddUp(r.shares, 1_000)).toBe(true);
  });

  it('gives nothing to a weight of nothing', () => {
    const r = splitByWeight(900, [
      { username: 'pebble', weight: 1 },
      { username: 'tinroof', weight: 0 },
    ]);
    if (!r.ok) throw new Error(r.reason);
    expect(shareOf(r.shares, 'tinroof')).toBe(0);
    expect(shareOf(r.shares, 'pebble')).toBe(900);
  });

  it('refuses weights that add to nothing', () => {
    const r = splitByWeight(900, [{ username: 'pebble', weight: 0 }]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe(SPLIT_REFUSAL.badWeights);
  });

  it('refuses a negative weight rather than paying somebody', () => {
    expect(
      splitByWeight(900, [
        { username: 'pebble', weight: 3 },
        { username: 'tinroof', weight: -1 },
      ]).ok,
    ).toBe(false);
  });
});

describe('reading a split', () => {
  it('finds the share of one player', () => {
    const r = splitEven(900, THREE);
    if (!r.ok) throw new Error(r.reason);
    expect(shareOf(r.shares, 'hatch')).toBe(300);
  });

  it('gives nothing for somebody not in it', () => {
    const r = splitEven(900, THREE);
    if (!r.ok) throw new Error(r.reason);
    expect(shareOf(r.shares, 'nobody_here')).toBe(0);
  });
});
