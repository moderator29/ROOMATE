import { describe, expect, it } from 'vitest';
import { REST } from '@roomate/content';
import { holdFor, holdTime } from './restClip.ts';

/** The generated `sit`, as `tools/meshy/glb-contract` reads it off the file. */
const SIT_SECONDS = 10.667;

describe('the span of a rest clip the rig holds', () => {
  it('holds the sit clip and plays every other one whole', () => {
    expect(holdFor('sit')).toEqual(REST.sitHold);
    expect(holdFor('lie')).toBeUndefined();
    expect(holdFor('idle')).toBeUndefined();
    expect(holdFor('walk')).toBeUndefined();
    expect(holdFor('scrub')).toBeUndefined();
  });

  it('starts the held pose at the top of its span', () => {
    expect(holdTime(0, REST.sitHold, SIT_SECONDS)).toBeCloseTo(REST.sitHold.from, 6);
  });

  it('never leaves the span, however long the raccoon sits there', () => {
    const { from, seconds } = REST.sitHold;
    for (let held = 0; held < 120; held += 0.017) {
      const at = holdTime(held, REST.sitHold, SIT_SECONDS);
      expect(at).toBeGreaterThanOrEqual(from);
      expect(at).toBeLessThanOrEqual(from + seconds);
    }
  });

  it('wraps a span that runs past the end of the clip back to the start', () => {
    const hold = { from: 10, seconds: 1.5 };
    expect(holdTime(0.4, hold, SIT_SECONDS)).toBeCloseTo(10.4, 6);
    // 10 + 1.2 is past the 10.667 the clip lasts, so it carries on from 0.
    expect(holdTime(1.2, hold, SIT_SECONDS)).toBeCloseTo(0.533, 3);
  });

  it('answers a time inside the clip for a clip that has no length', () => {
    expect(holdTime(3, REST.sitHold, 0)).toBe(0);
    expect(holdTime(3, { from: 1, seconds: 0 }, SIT_SECONDS)).toBe(0);
  });
});
