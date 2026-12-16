import { describe, expect, it } from 'vitest';
import { REST } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import { fitRestFrame, lieStage, sitDropFor } from './restFit.ts';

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

describe('getting into bed, staged', () => {
  /* Bed A in flat 3B: pillow at z 6.88, the bed running towards +Z. */
  const bed: RestFrame = {
    origin: { x: 1.2, y: 0.56 + REST.lieLift, z: 6.88 + REST.lieLength },
    head: { x: 1.2, z: 6.88 },
    facing: 0,
    pose: 'lie',
  };
  const standing = { x: 2.25, z: 7.5, facing: (270 * Math.PI) / 180 };
  const height = 1.408;

  it('starts exactly where he stopped, on his feet', () => {
    const start = lieStage(bed, standing, 0, height);
    expect(start.x).toBeCloseTo(standing.x, 6);
    expect(start.z).toBeCloseTo(standing.z, 6);
    expect(start.y).toBe(0);
    expect(start.tip).toBe(0);
  });

  it('sits on the edge on the side he came from before lying back', () => {
    const edge = lieStage(bed, standing, REST.lieEdgeShare, height);
    expect(edge.pose).toBe('sit');
    expect(edge.tip).toBe(0);
    expect(edge.x).toBeGreaterThan(1.2);
    expect(edge.y).toBeGreaterThan(0.2);
  });

  it('ends flat on his back with his head on the pillow, on top of the quilt', () => {
    const down = lieStage(bed, standing, 1, height);
    expect(down.tip).toBe(1);
    expect(down.pose).toBe('idle');
    expect(down.facing).toBeCloseTo(0, 6);
    expect(down.z - height * REST.lieHeadShare).toBeCloseTo(6.88, 6);
    expect(down.y).toBeGreaterThan(0.56);
  });

  it('never jumps between two frames', () => {
    let last = lieStage(bed, standing, 0, height);
    for (let i = 1; i <= 200; i++) {
      const next = lieStage(bed, standing, i / 200, height);
      expect(Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z)).toBeLessThan(0.05);
      expect(Math.abs(next.tip - last.tip)).toBeLessThan(0.05);
      last = next;
    }
  });
});
