import { describe, expect, it } from 'vitest';
import { FESTOONS } from '@roomate/content';
import { festoonBulbs, festoonPoint } from './Festoons.tsx';

describe('festoons', () => {
  it('hang over the street, above a lorry, sagging in the middle', () => {
    const run = FESTOONS.runs[0];
    if (run === undefined) throw new Error('no festoon runs');
    const [, ends] = festoonPoint(run, 0);
    const [, middle] = festoonPoint(run, 0.5);
    expect(middle).toBeLessThan(ends);
    expect(middle).toBeGreaterThan(4.5);
  });

  it('has a bulb every spacing, not a solid tube of light', () => {
    expect(festoonBulbs().length).toBeGreaterThan(60);
  });
});
