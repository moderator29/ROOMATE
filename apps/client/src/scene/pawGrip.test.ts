import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { elbowFor } from './pawGrip.ts';

describe('elbowFor', () => {
  const shoulder = new Vector3(0, 1, 0);

  it('keeps both bones their own length when the paw is in reach', () => {
    const paw = new Vector3(0.2, 0.8, 0.3);
    const elbow = elbowFor(shoulder, paw, new Vector3(0.3, 0.6, 0), 0.25, 0.22, new Vector3());
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(0.25, 5);
    expect(elbow.distanceTo(paw)).toBeCloseTo(0.22, 5);
  });

  it('bends the elbow the way it was already bending', () => {
    const paw = new Vector3(0, 1, 0.4);
    const elbow = elbowFor(shoulder, paw, new Vector3(0, 0.5, 0.2), 0.25, 0.22, new Vector3());
    expect(elbow.y).toBeLessThan(1);
  });

  it('meets a paw out of reach at full stretch, pointing at it', () => {
    const paw = new Vector3(0, 1, 2);
    const elbow = elbowFor(shoulder, paw, new Vector3(0, 0, 0.5), 0.25, 0.22, new Vector3());
    expect(elbow.z).toBeGreaterThan(0.24);
    expect(Math.abs(elbow.y - 1)).toBeLessThan(0.02);
  });
});
