import { describe, expect, it } from 'vitest';
import {
  chance,
  createRng,
  nextInt,
  nextRandom,
  pick,
  pickWeighted,
  seedFromString,
} from './rng.js';

function sequence(seed: number, count: number): number[] {
  let state = createRng(seed);
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const roll = nextRandom(state);
    state = roll.state;
    out.push(roll.value);
  }
  return out;
}

describe('seeded rng', () => {
  it('replays the same sequence from the same seed', () => {
    expect(sequence(1234, 8)).toEqual(sequence(1234, 8));
  });

  it('gives different sequences for different seeds', () => {
    expect(sequence(1234, 8)).not.toEqual(sequence(1235, 8));
  });

  it('stays inside 0 to 1', () => {
    for (const value of sequence(99, 500)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('spreads roughly evenly across four buckets', () => {
    const buckets = [0, 0, 0, 0];
    for (const value of sequence(7, 4000)) {
      const index = Math.min(3, Math.floor(value * 4));
      buckets[index] = (buckets[index] ?? 0) + 1;
    }
    for (const count of buckets) {
      expect(count).toBeGreaterThan(800);
      expect(count).toBeLessThan(1200);
    }
  });

  it('hashes a room code to a stable seed', () => {
    expect(seedFromString('FLAT3B')).toBe(seedFromString('FLAT3B'));
    expect(seedFromString('FLAT3B')).not.toBe(seedFromString('FLAT3C'));
  });

  it('bounds integers and never returns the bound', () => {
    let state = createRng(42);
    for (let i = 0; i < 200; i += 1) {
      const roll = nextInt(state, 5);
      state = roll.state;
      expect(roll.value).toBeGreaterThanOrEqual(0);
      expect(roll.value).toBeLessThan(5);
    }
    expect(nextInt(createRng(1), 0).value).toBe(0);
  });

  it('picks nothing from an empty list', () => {
    expect(pick(createRng(1), []).value).toBeUndefined();
    expect(pickWeighted(createRng(1), [], () => 1).value).toBeUndefined();
  });

  it('never picks a zero-weight item', () => {
    const items = [
      { id: 'never', weight: 0 },
      { id: 'always', weight: 5 },
    ];
    let state = createRng(3);
    for (let i = 0; i < 100; i += 1) {
      const picked = pickWeighted(state, items, (item) => item.weight);
      state = picked.state;
      expect(picked.value?.id).toBe('always');
    }
  });

  it('turns a probability into roughly that many hits', () => {
    let state = createRng(11);
    let hits = 0;
    for (let i = 0; i < 2000; i += 1) {
      const roll = chance(state, 0.25);
      state = roll.state;
      if (roll.value) hits += 1;
    }
    expect(hits).toBeGreaterThan(400);
    expect(hits).toBeLessThan(600);
  });

  it('is a value, not a global: the same state rolls the same number twice', () => {
    const state = createRng(5);
    expect(nextRandom(state).value).toBe(nextRandom(state).value);
  });
});
