import { describe, expect, it } from 'vitest';
import { clearOfCast, clearOfVehicles, VEHICLE_MARGIN_M, type CrowdVehicle } from './vehicles.js';

/** A car 4.4 m long and 1.8 m wide, pointing along +X. */
const CAR: CrowdVehicle = { x: 10, z: 0, facing: Math.PI / 2, length: 4.4, width: 1.8 };

describe('nobody stands inside a vehicle', () => {
  it('leaves somebody clear of every vehicle where they are', () => {
    expect(clearOfVehicles([CAR], 0, 0)).toEqual({ x: 0, z: 0 });
  });

  it('steps somebody by the car door out through the nearer side', () => {
    const out = clearOfVehicles([CAR], 10.5, 0.4);
    expect(out.x).toBeCloseTo(10.5);
    expect(out.z).toBeCloseTo(0.9 + VEHICLE_MARGIN_M);
  });

  it('steps somebody at the bonnet out past the nose', () => {
    const out = clearOfVehicles([CAR], 12.4, 0);
    expect(out.x).toBeCloseTo(12.2 + VEHICLE_MARGIN_M);
    expect(out.z).toBeCloseTo(0);
  });

  it('clears two cars nose to tail', () => {
    const behind: CrowdVehicle = { ...CAR, x: 15 };
    const out = clearOfVehicles([CAR, behind], 12.5, 0.2);
    for (const car of [CAR, behind]) {
      const dx = Math.abs(out.x - car.x) - car.length / 2;
      const dz = Math.abs(out.z - car.z) - car.width / 2;
      expect(Math.max(dx, dz)).toBeGreaterThan(0);
    }
  });
});

describe('nobody walks through the cast', () => {
  it('leaves a passer-by clear of the cast where they are', () => {
    expect(clearOfCast([{ x: 0, z: 0 }], 3, 0, 1.1)).toEqual({ x: 3, z: 0 });
  });

  it('steps a passer-by out to the clear radius, on their own side', () => {
    const out = clearOfCast([{ x: 0, z: 0 }], 0, -0.5, 1.1);
    expect(out.x).toBeCloseTo(0);
    expect(out.z).toBeCloseTo(-1.1);
  });

  it('clears somebody squeezed between two of them', () => {
    const cast = [
      { x: 0, z: 0 },
      { x: 1.6, z: 0 },
    ];
    const out = clearOfCast(cast, 0.8, 0.1, 1.1);
    for (const spot of cast) {
      expect(Math.hypot(out.x - spot.x, out.z - spot.z)).toBeGreaterThan(1.09);
    }
  });
});
