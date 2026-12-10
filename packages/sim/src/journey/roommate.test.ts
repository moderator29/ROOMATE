import { describe, expect, it } from 'vitest';
import { ROOMMATE_CONFRONT } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { roommateCatches } from './confront.js';

describe('roommateCatches', () => {
  it('never comes for anything but a snack', () => {
    const rng = createRng(1);
    const result = roommateCatches(rng, { verb: 'wash', day: 3, lastDay: null });
    expect(result).toEqual({ rng, due: false });
  });

  it('leaves the quiet days quiet', () => {
    const rng = createRng(1);
    const day = 5;
    const lastDay = day - ROOMMATE_CONFRONT.minDaysBetween + 1;
    expect(roommateCatches(rng, { verb: 'raid', day, lastDay }).due).toBe(false);
  });

  it('catches some snacks and not others, the same way for the same seed', () => {
    const run = (): boolean[] => {
      let rng = createRng(42);
      const caught: boolean[] = [];
      for (let snack = 0; snack < 40; snack += 1) {
        const result = roommateCatches(rng, { verb: 'raid', day: 10, lastDay: null });
        rng = result.rng;
        caught.push(result.due);
      }
      return caught;
    };
    const first = run();
    expect(run()).toEqual(first);
    expect(first.some(Boolean)).toBe(true);
    expect(first.every(Boolean)).toBe(false);
  });
});
