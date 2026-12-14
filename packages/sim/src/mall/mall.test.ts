import { describe, expect, it } from 'vitest';
import { ESCALATOR, MALL_STOREY } from '@roomate/content';
import { escalatorHeight, escalatorPath, escalatorStepU, handrailTravel } from './escalator.js';

describe('escalator path', () => {
  const path = escalatorPath(MALL_STOREY.height);

  it('is level at both landings and climbs one storey', () => {
    expect(escalatorHeight(path, 0)).toBe(0);
    expect(escalatorHeight(path, path.inclineFrom - path.curve)).toBe(0);
    expect(escalatorHeight(path, path.run)).toBeCloseTo(MALL_STOREY.height, 6);
  });

  it('never climbs faster than the incline and never steps back', () => {
    let last = 0;
    for (let u = 0; u <= path.run; u += 0.01) {
      const y = escalatorHeight(path, u);
      expect(y).toBeGreaterThanOrEqual(last - 1e-9);
      expect(y - last).toBeLessThanOrEqual(path.slope * 0.01 + 1e-9);
      last = y;
    }
  });

  it('tiles its steps exactly along the run', () => {
    expect(path.steps * path.pitch).toBeCloseTo(path.run, 9);
    expect(Math.abs(path.pitch - ESCALATOR.stepDepth)).toBeLessThan(0.05);
  });

  it('moves up steps away from the bottom and down steps towards it, at the rated speed', () => {
    const before = escalatorStepU(path, 3, 0, 'up');
    const after = escalatorStepU(path, 3, 1, 'up');
    const along = ESCALATOR.speed * Math.cos(Math.atan(path.slope));
    expect(after - before).toBeCloseTo(along, 6);
    expect(escalatorStepU(path, 3, 1, 'down')).toBeCloseTo(before - along, 6);
  });

  it('keeps every step on the visible run, wrapping under the comb plates', () => {
    for (let t = 0; t < 60; t += 0.7) {
      for (let i = 0; i < path.steps; i += 1) {
        const u = escalatorStepU(path, i, t, i % 2 === 0 ? 'up' : 'down');
        expect(u).toBeGreaterThanOrEqual(0);
        expect(u).toBeLessThan(path.run);
      }
    }
  });

  it('moves the handrail with the steps', () => {
    expect(handrailTravel(2, 'up')).toBeCloseTo(2 * ESCALATOR.speed, 9);
    expect(handrailTravel(2, 'down')).toBeCloseTo(-2 * ESCALATOR.speed, 9);
  });
});

/* The mall lift's tests moved with its rules to `../lift/machine.test.ts`. */
