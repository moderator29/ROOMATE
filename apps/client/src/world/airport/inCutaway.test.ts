import { describe, expect, it } from 'vitest';
import { inCutaway, type CutCone } from './inCutaway.ts';

const CONE: CutCone = {
  camera: { x: 0, y: 4, z: 10 },
  focus: { x: 0, y: 1, z: 0 },
  radius: 1,
  clearance: 0.5,
  flare: 0.5,
};

describe('the cutaway cone', () => {
  it('holds a point on the line between camera and player', () => {
    expect(inCutaway(0, 2.5, 5, CONE)).toBe(true);
  });
  it('leaves a point well off the line', () => {
    expect(inCutaway(4, 2.5, 5, CONE)).toBe(false);
  });
  it('leaves anything behind the player or behind the camera', () => {
    expect(inCutaway(0, 0.8, -1, CONE)).toBe(false);
    expect(inCutaway(0, 4.3, 11, CONE)).toBe(false);
  });
  it('is off when the radius is zero', () => {
    expect(inCutaway(0, 2.5, 5, { ...CONE, radius: 0 })).toBe(false);
  });
});
