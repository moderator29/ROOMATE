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
