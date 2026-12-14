import { describe, expect, it } from 'vitest';
import { stepFor } from './feet.ts';

describe('footsteps by footwear', () => {
  it('is a bare paw by default, never a shoe', () => {
    for (const surface of ['board', 'tile', 'rug'] as const) {
      expect(stepFor('none', surface, false).sound).toBe('stepBare');
    }
  });

  it('uses the hard-soled steps only for shoes', () => {
    expect(stepFor('shoes', 'tile', false).sound).toBe('stepTileWalk');
    expect(stepFor('shoes', 'board', true).sound).toBe('stepRun');
    expect(stepFor('slippers', 'board', false).sound).toBe('stepSlipper');
    expect(stepFor('sandals', 'tile', false).sound).toBe('stepSlipper');
  });

  it('is quieter on a rug and in socks, and louder at a run', () => {
    expect(stepFor('none', 'rug', false).gain).toBeLessThan(stepFor('none', 'board', false).gain);
    expect(stepFor('socks', 'board', false).gain).toBeLessThan(
      stepFor('none', 'board', false).gain,
    );
    expect(stepFor('none', 'board', true).gain).toBeGreaterThan(
      stepFor('none', 'board', false).gain,
    );
  });
});

describe('the steps table', () => {
  it('falls back to the nearest surface, never to silence', () => {
    // Shoes have no paving cell: the tile step plays.
    expect(stepFor('shoes', 'paving', false).sound).toBe('stepTileWalk');
    // Nothing has grass yet: a rug's soft step plays.
    expect(stepFor('slippers', 'grass', false).sound).toBe('stepSlipper');
    expect(stepFor('none', 'grass', false).gain).toBeLessThan(stepFor('none', 'board', false).gain);
  });

  it('has a step for every kind of feet on every surface', () => {
    for (const feet of ['none', 'socks', 'slippers', 'sandals', 'shoes'] as const) {
      for (const surface of ['board', 'tile', 'rug', 'paving', 'grass'] as const) {
        const step = stepFor(feet, surface, false);
        expect(step.gain, `${feet} on ${surface}`).toBeGreaterThan(0);
      }
    }
  });
});
