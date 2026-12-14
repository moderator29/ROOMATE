import { describe, expect, it } from 'vitest';
import { STEPS } from '@roomate/content';
import { stepFor } from './feet.ts';

describe('footsteps by footwear', () => {
  it('is a bare paw by default, never a shoe', () => {
    expect(stepFor('none', 'board', false).sound).toBe('padBoard');
    expect(stepFor('none', 'tile', false).sound).toBe('padTile');
    expect(stepFor('none', 'rug', false).sound).toBe('padRug');
    expect(stepFor('none', 'paving', false).sound).toBe('padStone');
    expect(stepFor('none', 'grass', false).sound).toBe('padGrass');
  });

  it('uses the hard-soled steps only for shoes', () => {
    expect(stepFor('shoes', 'tile', false).sound).toBe('stepTileWalk');
    expect(stepFor('shoes', 'board', true).sound).toBe('stepRun');
    expect(stepFor('slippers', 'board', false).sound).toBe('stepSlipper');
    expect(stepFor('sandals', 'tile', false).sound).toBe('stepSlipper');
  });

  it('is quieter in socks, and louder at a run', () => {
    expect(stepFor('socks', 'board', false).gain).toBeLessThan(
      stepFor('none', 'board', false).gain,
    );
    expect(stepFor('none', 'board', true).gain).toBeGreaterThan(
      stepFor('none', 'board', false).gain,
    );
  });
});

describe('the steps table', () => {
  it('fills every cell, so no foot on any surface needs a fallback', () => {
    for (const row of Object.values(STEPS)) {
      for (const surface of ['board', 'tile', 'rug', 'paving', 'tarmac', 'grass'] as const) {
        expect(row[surface], surface).toBeDefined();
      }
    }
    // Out of doors, shoes on paving are the hard step, a shade duller.
    expect(stepFor('shoes', 'paving', false).sound).toBe('stepTileWalk');
    expect(stepFor('slippers', 'grass', false).sound).toBe('padGrass');
  });

  it('has a step for every kind of feet on every surface', () => {
    for (const feet of ['none', 'socks', 'slippers', 'sandals', 'shoes'] as const) {
      for (const surface of ['board', 'tile', 'rug', 'paving', 'tarmac', 'grass'] as const) {
        const step = stepFor(feet, surface, false);
        expect(step.gain, `${feet} on ${surface}`).toBeGreaterThan(0);
      }
    }
  });
});
