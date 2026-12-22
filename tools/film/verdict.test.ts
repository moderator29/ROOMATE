import { describe, expect, it } from 'vitest';
import { faults, looks, type Look } from './verdict.ts';

const alive = (n: number): Look[] =>
  Array.from({ length: n }, () => ({ mean: 90, spread: 40, change: 12 }));

describe('what is wrong with a take', () => {
  it('passes one that moves', () => {
    expect(faults(alive(48), 48)).toEqual([]);
  });
  it('names a blank frame, even one between two good ones', () => {
    const take = alive(48);
    take[24] = { mean: 2, spread: 0, change: 200 };
    expect(faults(take, 48)).toEqual(['blank at 1.00 s', 'a flash at 1.00 s']);
  });
  it('names a picture that stands still, unless it is meant to', () => {
    const take = alive(48).map((f, i) => (i > 23 && i < 36 ? { ...f, change: 0 } : f));
    expect(faults(take, 48)).toEqual(['stands still from 0.96 s']);
    expect(faults(take, 48, true)).toEqual([]);
  });
  it('names a missing frame', () => {
    expect(faults(alive(47), 48)).toEqual(['47 frames where 48 were asked for']);
  });
  it('reads brightness, spread and change off the samples', () => {
    const [first, next] = looks(Buffer.from([0, 0, 100, 100, 0, 0, 100, 160]), 4);
    expect(first).toEqual({ mean: 50, spread: 50, change: 255 });
    expect(next?.change).toBe(60);
  });
});
