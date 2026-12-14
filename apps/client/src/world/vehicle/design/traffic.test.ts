/** The traffic field sorts cars by distance and keeps a street to a few draw calls. */

import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { TRAFFIC_DESIGNS, VEHICLE_LOD } from '@roomate/content';
import { sampleStreet, TrafficField } from './traffic.ts';

describe('the traffic field', () => {
  const cars = sampleStreet(TRAFFIC_DESIGNS, 28);
  const field = new TrafficField(TRAFFIC_DESIGNS, cars.length);

  it('lays out a test street with parked rows square in their bays', () => {
    expect(cars).toHaveLength(28);
    const parked = cars.filter((c) => Math.abs(c.x) > 4).sort((a, b) => a.z - b.z);
    const left = parked.filter((c) => c.x > 0).map((c) => c.z);
    const gaps = left.slice(1).map((z, i) => z - (left[i] ?? 0));
    expect(new Set(gaps.map((g) => g.toFixed(3))).size).toBe(1);
  });

  it('keeps every model inside the middle and far budgets', () => {
    for (const [id, tris] of field.trianglesPerCar) {
      expect(tris.mid, id).toBeLessThanOrEqual(VEHICLE_LOD.mid.maxTriangles);
      expect(tris.far, id).toBeLessThanOrEqual(VEHICLE_LOD.far.maxTriangles);
    }
  });

  it('hands the cars beside the camera back to be drawn whole', () => {
    field.update(new Vector3(0, 1.5, 0), cars);
    for (const car of field.near) expect(Math.hypot(car.x, car.z)).toBeLessThan(14);
    expect(field.near.length).toBeLessThan(cars.length);
  });

  it('keeps a car that is not built whole yet in the field', () => {
    field.update(new Vector3(0, 1.5, 0), cars, () => false);
    expect(field.near).toHaveLength(0);
  });

  it('draws a whole street of every model in seven calls at most', () => {
    field.update(new Vector3(0, 1.5, -500), cars);
    // One batched draw per surface, whatever the models, plus the shadows.
    expect(field.drawCalls()).toBeLessThanOrEqual(7);
  });
});
