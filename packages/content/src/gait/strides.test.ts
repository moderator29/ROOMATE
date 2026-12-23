import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../characters.js';
import { GAIT_FEEL } from './feel.js';
import { STRIDES } from './strides.js';

describe('the measured strides', () => {
  it('has one for every member of the cast', () => {
    for (const character of CHARACTERS) {
      expect(STRIDES[character.id], character.id).toBeDefined();
    }
    expect(Object.keys(STRIDES).sort()).toEqual(CHARACTERS.map((c) => c.id).sort());
  });

  it.each(CHARACTERS.map((c) => c.id))('%s has a stride a raccoon could walk', (id) => {
    const stride = STRIDES[id];
    for (const clip of [stride.walk, stride.run]) {
      expect(clip.cycleSeconds).toBeGreaterThan(0.3);
      expect(clip.cycleSeconds).toBeLessThan(2.5);
      expect(clip.cycles).toBeGreaterThanOrEqual(1);
      expect(clip.strideM).toBeGreaterThan(0.2);
      expect(clip.strideM).toBeLessThan(3);
      for (const foot of [0, 1] as const) {
        expect(clip.down[foot]).toBeGreaterThan(0.1);
        expect(clip.down[foot]).toBeLessThan(0.9);
      }
      /* The right foot lands about half a cycle after the left: he does not hop. */
      expect(Math.abs(clip.lands[1] - clip.lands[0] - 0.5)).toBeLessThan(0.1);
    }
    /* A stroll keeps a foot on the floor; a run leaves it. */
    expect(stride.walk.down[0] + stride.walk.down[1]).toBeGreaterThan(1);
    expect(stride.run.down[0] + stride.run.down[1]).toBeLessThan(1);
    expect(stride.run.strideM).toBeGreaterThan(stride.walk.strideM);
    expect(stride.legM).toBeGreaterThan(0.2);
    expect(stride.legM).toBeLessThan(0.6);
    expect(stride.soleM).toBeGreaterThanOrEqual(0);
    expect(stride.soleM).toBeLessThan(0.08);
  });

  it('asks for quicker steps the faster he goes at each end of the range', () => {
    const cadence = GAIT_FEEL.cadence;
    expect(cadence[0][1]).toBeLessThan(cadence[cadence.length - 1]?.[1] ?? 0);
    for (let i = 1; i < cadence.length; i += 1) {
      expect(cadence[i]?.[0] ?? 0).toBeGreaterThan(cadence[i - 1]?.[0] ?? 0);
    }
  });
});
