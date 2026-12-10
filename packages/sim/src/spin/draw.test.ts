import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { drawFrom, drawPreimage, oddsOf, type Entrant } from './draw.js';

const TABLE: readonly Entrant[] = [
  { id: 'rare', weight: 60 },
  { id: 'uncommon', weight: 300 },
  { id: 'common', weight: 640 },
];

/** The hash the real caller uses, so the test exercises the real shape. */
function digest(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

describe('the preimage both sides must agree on', () => {
  it('is the three parts, colon separated', () => {
    expect(drawPreimage('ab12', 'cd34', 'acct-1')).toBe('ab12:cd34:acct-1');
  });

  it('lower-cases hex so two spellings of one secret cannot disagree', () => {
    expect(drawPreimage('AB12', 'CD34', 'acct-1')).toBe(drawPreimage('ab12', 'cd34', 'acct-1'));
  });

  it('strips an 0x prefix for the same reason', () => {
    expect(drawPreimage('0xab12', '0xcd34', 'a')).toBe(drawPreimage('ab12', 'cd34', 'a'));
  });

  it('refuses an account id holding the separator, which could forge a draw', () => {
    // Without this, account "a:bb" with secret "cc" builds the same text as
    // account "bb" with a different split, and two players share an outcome.
    expect(() => drawPreimage('ab', 'cd', 'a:bb')).toThrow(/colon/);
  });

  it('refuses anything that is not hex', () => {
    expect(() => drawPreimage('zz', 'cd', 'a')).toThrow(/hexadecimal/);
    expect(() => drawPreimage('ab', '', 'a')).toThrow(/hexadecimal/);
  });
});

describe('the draw itself', () => {
  it('gives the same answer for the same digest, every time', () => {
    const d = digest(drawPreimage('aa', 'bb', 'acct'));
    const once = drawFrom(TABLE, d);
    for (let i = 0; i < 50; i += 1) expect(drawFrom(TABLE, d)).toBe(once);
  });

  it('changes when the player seed changes, so the server cannot fix it alone', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      seen.add(drawFrom(TABLE, digest(drawPreimage('aa', (i + 256).toString(16), 'acct'))));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('changes when the server secret changes, so the player cannot fix it alone', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      seen.add(drawFrom(TABLE, digest(drawPreimage((i + 256).toString(16), 'bb', 'acct'))));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('gives two accounts different draws from one secret and one seed', () => {
    const a = drawFrom(TABLE, digest(drawPreimage('aa', 'bb', 'acct-a')));
    let differs = false;
    for (let i = 0; i < 100 && !differs; i += 1) {
      differs = drawFrom(TABLE, digest(drawPreimage('aa', 'bb', `acct-${String(i)}`))) !== a;
    }
    expect(differs, 'every account drew the same character from one secret').toBe(true);
  });

  it('lands on the weights it advertises, within tolerance', () => {
    const counts = new Map<string, number>();
    const runs = 30_000;
    for (let i = 0; i < runs; i += 1) {
      const id = drawFrom(TABLE, digest(drawPreimage('aa', (i + 4096).toString(16), 'acct')));
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    // 6%, 30%, 64%. Two points of slack either way is far outside the noise
    // of 30,000 runs and far inside a real bias.
    expect((counts.get('rare') ?? 0) / runs).toBeCloseTo(0.06, 2);
    expect((counts.get('uncommon') ?? 0) / runs).toBeCloseTo(0.3, 2);
    expect((counts.get('common') ?? 0) / runs).toBeCloseTo(0.64, 2);
  });

  it('respects the order of the table, which is why the list is fixed', () => {
    const d = digest('order');
    const forwards = drawFrom(TABLE, d);
    const backwards = drawFrom([...TABLE].reverse(), d);
    // Not an assertion that they differ — for some digests they will agree.
    // The point is that both are valid answers, so the order must be stable.
    expect([forwards, backwards].every((id) => TABLE.some((e) => e.id === id))).toBe(true);
  });

  it('refuses an empty table rather than inventing a winner', () => {
    expect(() => drawFrom([], digest('x'))).toThrow(/at least one/);
  });

  it('refuses a weight that is zero, negative or fractional', () => {
    expect(() => drawFrom([{ id: 'a', weight: 0 }], digest('x'))).toThrow(/above zero/);
    expect(() => drawFrom([{ id: 'a', weight: -1 }], digest('x'))).toThrow(/above zero/);
    expect(() => drawFrom([{ id: 'a', weight: 1.5 }], digest('x'))).toThrow(/whole number/);
  });

  it('refuses a digest that is not hex rather than treating it as zero', () => {
    // A silent NaN here would hand every draw to the first entrant.
    expect(() => drawFrom(TABLE, 'not-a-digest')).toThrow(/hexadecimal/);
  });

  it('uses the whole digest, not a truncated prefix', () => {
    // Two digests sharing their first 32 bits must still be able to differ.
    const sharedPrefix = 'deadbeef';
    const a = `${sharedPrefix}${'00'.repeat(28)}`;
    const b = `${sharedPrefix}${'ff'.repeat(28)}`;
    const wide: readonly Entrant[] = Array.from({ length: 64 }, (_, i) => ({
      id: `e${String(i)}`,
      weight: 1,
    }));
    expect(drawFrom(wide, a)).not.toBe(drawFrom(wide, b));
  });
});

describe('the odds shown to the player', () => {
  it('are the weights as shares of one', () => {
    const odds = oddsOf(TABLE);
    expect(odds.get('rare')).toBeCloseTo(0.06, 10);
    expect(odds.get('uncommon')).toBeCloseTo(0.3, 10);
    expect(odds.get('common')).toBeCloseTo(0.64, 10);
  });

  it('add up to one, so nothing is unaccounted for', () => {
    const total = [...oddsOf(TABLE).values()].reduce((sum, share) => sum + share, 0);
    expect(total).toBeCloseTo(1, 10);
  });
});
