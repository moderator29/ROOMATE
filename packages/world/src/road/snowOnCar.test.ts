import { describe, expect, it } from 'vitest';
import { snowOnCar } from './snowOnCar.js';

describe('snow on a car', () => {
  it('caps one that has always stood in the street', () => {
    expect(snowOnCar({ state: 'parked', seconds: Infinity, underCover: false })).toEqual({
      roof: 1,
      bonnet: 1,
    });
  });

  it('settles slowly on one just parked, on the roof before the warm bonnet', () => {
    const now = snowOnCar({ state: 'parked', seconds: 0, underCover: false });
    const later = snowOnCar({ state: 'parked', seconds: 120, underCover: false });
    expect(now).toEqual({ roof: 0, bonnet: 0 });
    expect(later.roof).toBeGreaterThan(later.bonnet);
    expect(later.bonnet).toBeGreaterThan(0);
  });

  it('is gone from one driven for a minute, off the bonnet first', () => {
    const early = snowOnCar({ state: 'driven', seconds: 20, underCover: false });
    expect(early.bonnet).toBe(0);
    expect(early.roof).toBeGreaterThan(0);
    for (const seconds of [60, 61, Infinity])
      expect(snowOnCar({ state: 'driven', seconds, underCover: false })).toEqual({
        roof: 0,
        bonnet: 0,
      });
  });

  it('never lies on one under a roof', () => {
    for (const state of ['parked', 'driven'] as const)
      for (const seconds of [0, 30, Infinity])
        expect(snowOnCar({ state, seconds, underCover: true })).toEqual({ roof: 0, bonnet: 0 });
  });
});
