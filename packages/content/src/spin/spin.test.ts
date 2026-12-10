import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../characters.js';
import { RARITIES, SPIN_ENTRANTS, SPIN_POOL, SPIN_TOTAL_WEIGHT, weightOf } from './odds.js';
import { LIVES, lifeOf } from './lives.js';

describe('who can be dealt', () => {
  it('offers every playable raccoon and no unplayable one', () => {
    const playable = CHARACTERS.filter((c) => c.playable)
      .map((c) => c.id)
      .sort();
    expect([...SPIN_POOL.map((e) => e.id)].sort()).toEqual(playable);
  });

  it('never offers the Landlord, who is somebody you meet', () => {
    expect(SPIN_POOL.some((entry) => entry.id === 'landlord')).toBe(false);
  });

  it('offers nobody twice', () => {
    expect(new Set(SPIN_POOL.map((e) => e.id)).size).toBe(SPIN_POOL.length);
  });

  it('only offers raccoons that have a model to show', () => {
    for (const entry of SPIN_POOL) {
      const def = CHARACTERS.find((c) => c.id === entry.id);
      expect(def?.model, `"${entry.id}" is in the pool with no model`).not.toBeNull();
    }
  });
});

describe('the odds', () => {
  it('add up to the total the odds screen prints', () => {
    const total = SPIN_ENTRANTS.reduce((sum, e) => sum + e.weight, 0);
    expect(total).toBe(SPIN_TOTAL_WEIGHT);
  });

  it('make a rare raccoon rarer than an uncommon one, and so on down', () => {
    expect(weightOf('rare')).toBeLessThan(weightOf('uncommon'));
    expect(weightOf('uncommon')).toBeLessThan(weightOf('common'));
  });

  it('give every band at least one raccoon, so no band is a lie', () => {
    for (const band of RARITIES) {
      expect(
        SPIN_POOL.some((entry) => entry.rarity === band.id),
        `nobody is ${band.id}`,
      ).toBe(true);
    }
  });

  it('print exactly, with no recurring decimal to round', () => {
    // The odds screen prints these three numbers. If a weight moves, the
    // screen would start rounding and the promise would stop being exact.
    expect(weightOf('rare') / SPIN_TOTAL_WEIGHT).toBeCloseTo(0.02, 10);
    expect(weightOf('uncommon') / SPIN_TOTAL_WEIGHT).toBeCloseTo(0.06, 10);
    expect(weightOf('common') / SPIN_TOTAL_WEIGHT).toBeCloseTo(0.064, 10);
  });

  it('leave the rare band genuinely rare: under one spin in ten', () => {
    const rare = SPIN_POOL.filter((e) => e.rarity === 'rare').length * weightOf('rare');
    expect(rare / SPIN_TOTAL_WEIGHT).toBeLessThan(0.1);
    expect(rare).toBeGreaterThan(0);
  });
});

describe('the founder ruling: rarity buys distinctiveness, not power', () => {
  it('writes a life for every raccoon in the pool, and no other', () => {
    expect([...LIVES.map((l) => l.id)].sort()).toEqual([...SPIN_POOL.map((e) => e.id)].sort());
  });

  it('names what is harder about being each one', () => {
    // The binding test from docs/design/SPIN.md §2. A character with no
    // named cost is a reward, not a role, and does not belong in the pool.
    for (const life of LIVES) {
      expect(life.harder.trim().length, `"${life.id}" has no harder`).toBeGreaterThan(0);
      expect(life.easier.trim().length, `"${life.id}" has no easier`).toBeGreaterThan(0);
    }
  });

  it('keeps every line short enough for the card it sits on', () => {
    for (const life of LIVES) {
      expect(life.harder.split(/\s+/).length, `"${life.id}" harder`).toBeLessThanOrEqual(12);
      expect(life.easier.split(/\s+/).length, `"${life.id}" easier`).toBeLessThanOrEqual(12);
    }
  });

  it('gives every raccoon a teaser for the locked roster', () => {
    for (const life of LIVES) {
      expect(life.teaser.trim().length, `"${life.id}" has no teaser`).toBeGreaterThan(20);
    }
  });

  it('pays for a richer start with a higher expectation', () => {
    // This is the whole mechanism. If money ever stopped costing standing,
    // the rare raccoons would simply be better and the draw unfair.
    const richest = [...LIVES].sort((a, b) => b.startCoinsMinor - a.startCoinsMinor).slice(0, 3);
    const poorest = [...LIVES].sort((a, b) => a.startCoinsMinor - b.startCoinsMinor).slice(0, 3);
    const avg = (set: typeof richest): number =>
      set.reduce((sum, l) => sum + l.expectation, 0) / set.length;
    expect(avg(richest), 'the richest are not expected to carry the flat').toBeGreaterThan(
      avg(poorest),
    );
  });

  it('lets nobody at all start both richer and less expected than somebody else', () => {
    // The precise failure the ruling forbids: a strictly better life. Checked
    // across every pair in the pool, not only rare against common, because an
    // uncommon raccoon being strictly easier than a common one is the same
    // fault wearing a different label. Equal money with differing expectation
    // is fine — that is two shapes of the same week.
    for (const a of LIVES) {
      for (const b of LIVES) {
        if (a.id === b.id) continue;
        const strictlyBetter =
          a.startCoinsMinor > b.startCoinsMinor && a.expectation < b.expectation;
        expect(strictlyBetter, `${a.id} is strictly easier than ${b.id}`).toBe(false);
      }
    }
  });

  it('keeps the Boss rich and the Freeloader broke, as written', () => {
    expect(lifeOf('boss').startCoinsMinor).toBeGreaterThan(lifeOf('freeloader').startCoinsMinor);
    expect(lifeOf('boss').expectation).toBeGreaterThan(lifeOf('freeloader').expectation);
  });

  it('starts nobody with a rent already in their pocket', () => {
    // A raccoon who can pay rent on day one has no first week.
    for (const life of LIVES) {
      expect(life.startCoinsMinor, `"${life.id}" starts too rich`).toBeLessThan(120_000);
    }
  });
});

describe('the pool feeding the draw', () => {
  it('hands the draw the same order it is written in', () => {
    expect(SPIN_ENTRANTS.map((e) => e.id)).toEqual(SPIN_POOL.map((e) => e.id));
  });

  it('carries each raccoon its own band weight', () => {
    for (const entry of SPIN_POOL) {
      const entrant = SPIN_ENTRANTS.find((e) => e.id === entry.id);
      expect(entrant?.weight).toBe(weightOf(entry.rarity));
    }
  });
});
