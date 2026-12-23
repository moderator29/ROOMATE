import { describe, expect, it } from 'vitest';
import { GAIT_FEEL } from '@roomate/content';
import { bodyAt, type BodyHere } from '../bodiesHere.ts';
import { slipPast } from './slipPast.ts';

const body = (x: number, z: number): BodyHere => bodyAt('boss', true, { x, z, facing: 0 });
const he = { x: 0, z: 0, facing: 0 };

describe('slipping past somebody', () => {
  it('takes the near shoulder back, whichever side he is passed on', () => {
    /* Facing +Z his left is +X. A turn to his left takes the left shoulder back. */
    expect(slipPast(he, [body(0.5, 0)])).toBeGreaterThan(0.4);
    expect(slipPast(he, [body(-0.5, 0)])).toBeLessThan(-0.4);
    const turned = { ...he, facing: Math.PI };
    expect(slipPast(turned, [body(0.5, 0)])).toBeLessThan(-0.4);
  });

  it('is nothing for himself, for nobody, for somebody dead ahead or out of reach', () => {
    expect(slipPast(he, [])).toBe(0);
    expect(slipPast(he, [body(0, 0)])).toBe(0);
    expect(slipPast(he, [body(0, 0.6)])).toBeCloseTo(0);
    /* His own place a frame ago, at a run on a slow phone, hides nobody. */
    expect(slipPast(he, [body(0, -0.24), body(0.5, 0)])).toBe(slipPast(he, [body(0.5, 0)]));
    expect(slipPast(he, [{ ...body(0.5, 0), resting: true }])).toBe(0);
    /* Drawn a step aside from where he is, his own body is still not somebody to slip past. */
    const own = body(0.3, 0);
    expect(slipPast(he, [own], own.aside)).toBe(0);
    expect(slipPast(he, [body(GAIT_FEEL.pass.reachMetres + 0.1, 0)])).toBe(0);
  });

  it('comes on smoothly as somebody comes into reach', () => {
    let last = 0;
    for (let x = GAIT_FEEL.pass.reachMetres; x > 0.4; x -= 0.05) {
      const now = slipPast(he, [body(x, 0)]);
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now - last).toBeLessThan(0.1);
      last = now;
    }
  });
});
