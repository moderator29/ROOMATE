import { describe, expect, it } from 'vitest';
import { REST } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import { fitRestFrame, sitDropFor } from './restFit.ts';

const SEAT = 0.445;

function sitting(): RestFrame {
  return {
    origin: { x: 1, y: SEAT - REST.sitSink, z: 2 },
    head: { x: 1, z: 2 },
    facing: 0,
    pose: 'sit',
  };
}

describe('a seat fitted to the body on it', () => {
  it('keeps the hips just over the cushion whatever the height', () => {
    for (const height of [1.0, 1.27, 1.408, 1.48]) {
      const fitted = fitRestFrame(sitting(), height);
      const hips = fitted.origin.y + height * REST.sitHipShare;
      expect(hips - SEAT).toBeCloseTo(REST.sitHipOverSeatM, 6);
    }
  });

  it('drops a smaller body less far under the seat than a bigger one', () => {
    expect(sitDropFor(1.0)).toBeLessThan(sitDropFor(1.48));
  });

  it('leaves the place on the seat and the facing alone', () => {
    const fitted = fitRestFrame(sitting(), 1.2);
    expect(fitted.origin.x).toBe(1);
    expect(fitted.origin.z).toBe(2);
    expect(fitted.facing).toBe(0);
  });

  it('never puts the feet under the floor', () => {
    const low = { ...sitting(), origin: { x: 0, y: 0, z: 0 } };
    expect(fitRestFrame(low, 1.6).origin.y).toBeGreaterThanOrEqual(0);
  });

  it('leaves an exact seat (a car floor under his soles) where it was put', () => {
    const car: RestFrame = { ...sitting(), origin: { x: 0, y: 0.385, z: 0 }, exact: true };
    expect(fitRestFrame(car, 1.48)).toBe(car);
  });

  it('leaves a lying body where the sim laid it', () => {
    const lying: RestFrame = { ...sitting(), pose: 'lie' };
    expect(fitRestFrame(lying, 1.0)).toBe(lying);
  });
});
