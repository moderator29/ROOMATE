import { describe, expect, it } from 'vitest';
import { faults, jumps, looks, type Look } from './verdict.ts';

const alive = (n: number): Look[] =>
  Array.from({ length: n }, () => ({ mean: 90, spread: 40, change: 12, like: 0.99 }));

describe('what is wrong with a take', () => {
  it('passes one that moves', () => {
    expect(faults(alive(48), 48)).toEqual([]);
  });
  it('names a blank frame, even one between two good ones', () => {
    const take = alive(48);
    take[24] = { mean: 2, spread: 0, change: 200, like: 0 };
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
    expect(first).toEqual({ mean: 50, spread: 50, change: 255, like: 0 });
    expect(next?.change).toBe(60);
  });
  it('says where the light jumps, and not where the picture is cut or slowly brightens', () => {
    const stepped = alive(48).map((f, i) => (i < 30 ? f : { ...f, mean: 102 }));
    expect(jumps(stepped)).toEqual(['the light jumps at 1.25 s']);
    expect(jumps(stepped.map((f, i) => (i === 30 ? { ...f, like: 0.2 } : f)))).toEqual([]);
    expect(jumps(alive(48).map((f, i) => ({ ...f, mean: 60 + i * 7 })))).toEqual([]);
  });
  it('knows a paler picture for the same one, and another for another', () => {
    const [, paler, other] = looks(
      Buffer.from([0, 40, 80, 120, 60, 80, 100, 120, 120, 80, 100, 60]),
      4,
    );
    expect(paler?.like).toBeCloseTo(1);
    expect(other?.like).toBeLessThan(0);
  });
});
