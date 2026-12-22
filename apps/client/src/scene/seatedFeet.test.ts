import { describe, expect, it } from 'vitest';
import { REST } from '@roomate/content';
import { legSwing } from './seatedFeet.ts';

const { swing } = REST.seat.feet;
const STEP = 1 / 60;
const turn = Array.from({ length: Math.round(swing.everySeconds / STEP) }, (_, i) =>
  legSwing(i * STEP, 0),
);

describe('a leg that hangs', () => {
  it('is still more than it swings', () => {
    const still = turn.filter((angle) => angle === 0).length;
    expect(still / turn.length).toBeGreaterThan(0.5);
  });

  it('swings both ways, no further than it may, and never jumps', () => {
    const most = (swing.degrees * Math.PI) / 180;
    expect(Math.max(...turn)).toBeGreaterThan(most * 0.4);
    expect(Math.min(...turn)).toBeLessThan(-most * 0.4);
    expect(Math.max(...turn.map(Math.abs))).toBeLessThanOrEqual(most);
    const jumps = turn.slice(1).map((angle, i) => Math.abs(angle - (turn[i] ?? 0)));
    expect(Math.max(...jumps)).toBeLessThan(0.02);
  });

  it('does not swing in step with the next raccoon', () => {
    expect(legSwing(1, 0)).not.toBeCloseTo(legSwing(1, 0.5), 3);
  });
});
