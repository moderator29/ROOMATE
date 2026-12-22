import { describe, expect, it } from 'vitest';
import { splitRent } from './rent.js';

const total = (shares: readonly { amountMinor: number }[]): number =>
  shares.reduce((sum, share) => sum + share.amountMinor, 0);

describe('splitting what the jar cannot cover', () => {
  it('splits evenly between flatmates who can all pay', () => {
    const split = splitRent(900, [
      { id: 'a', balanceMinor: 5000 },
      { id: 'b', balanceMinor: 400 },
      { id: 'c', balanceMinor: 300 },
    ]);
    expect(split?.shares).toEqual([
      { id: 'a', amountMinor: 300 },
      { id: 'b', amountMinor: 300 },
      { id: 'c', amountMinor: 300 },
    ]);
    expect(split?.fairMinor).toBe(300);
  });

  it('has the others cover for a flatmate who is short', () => {
    const split = splitRent(900, [
      { id: 'rich', balanceMinor: 5000 },
      { id: 'broke', balanceMinor: 100 },
      { id: 'fine', balanceMinor: 5000 },
    ]);
    expect(split?.shares).toEqual([
      { id: 'rich', amountMinor: 400 },
      { id: 'broke', amountMinor: 100 },
      { id: 'fine', amountMinor: 400 },
    ]);
    expect(split?.fairMinor).toBe(300);
  });

  it('asks nothing of an empty purse, and all of it of the one who has it', () => {
    const split = splitRent(700, [
      { id: 'empty', balanceMinor: 0 },
      { id: 'payer', balanceMinor: 700 },
    ]);
    expect(split?.shares).toEqual([
      { id: 'empty', amountMinor: 0 },
      { id: 'payer', amountMinor: 700 },
    ]);
  });

  it('charges nobody when everybody together cannot cover it', () => {
    expect(
      splitRent(1000, [
        { id: 'a', balanceMinor: 499 },
        { id: 'b', balanceMinor: 500 },
      ]),
    ).toBeNull();
  });

  it('has nothing to say with no shortfall or nobody home', () => {
    expect(splitRent(0, [{ id: 'a', balanceMinor: 100 }])).toBeNull();
    expect(splitRent(-5, [{ id: 'a', balanceMinor: 100 }])).toBeNull();
    expect(splitRent(100, [])).toBeNull();
    expect(splitRent(0.5, [{ id: 'a', balanceMinor: 100 }])).toBeNull();
  });

  it('always collects exactly the shortfall, never more than a purse holds, in whole units', () => {
    // A small seeded generator: the sim has no Math.random.
    let seed = 12345;
    const next = (): number => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed;
    };
    for (let run = 0; run < 500; run += 1) {
      const payers = Array.from({ length: 1 + (next() % 5) }, (_, index) => ({
        id: `p${String(index)}`,
        balanceMinor: next() % 2000,
      }));
      const shortfall = 1 + (next() % 4000);
      const split = splitRent(shortfall, payers);
      const together = payers.reduce((sum, payer) => sum + payer.balanceMinor, 0);
      if (together < shortfall) {
        expect(split).toBeNull();
        continue;
      }
      expect(split).not.toBeNull();
      if (split === null) continue;
      expect(total(split.shares)).toBe(shortfall);
      split.shares.forEach((share, index) => {
        expect(Number.isInteger(share.amountMinor)).toBe(true);
        expect(share.amountMinor).toBeGreaterThanOrEqual(0);
        expect(share.amountMinor).toBeLessThanOrEqual(payers[index]?.balanceMinor ?? 0);
      });
    }
  });

  it('never asks a richer flatmate for less than a poorer one', () => {
    const split = splitRent(1000, [
      { id: 'a', balanceMinor: 50 },
      { id: 'b', balanceMinor: 300 },
      { id: 'c', balanceMinor: 9000 },
      { id: 'd', balanceMinor: 9000 },
    ]);
    const paid = split?.shares.map((share) => share.amountMinor) ?? [];
    expect(paid).toEqual([50, 300, 325, 325]);
  });

  it('treats a nonsense balance as an empty purse', () => {
    const split = splitRent(100, [
      { id: 'odd', balanceMinor: Number.NaN },
      { id: 'ok', balanceMinor: 100 },
    ]);
    expect(split?.shares).toEqual([
      { id: 'odd', amountMinor: 0 },
      { id: 'ok', amountMinor: 100 },
    ]);
  });
});
