import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { generateDistrict } from './generate.js';
import { cameraBlockersOf, clearCameraFraction } from './camera.js';

const layout = generateDistrict(MARKET_ROW);
const blockers = cameraBlockersOf(layout);

describe('the camera stays out of the walls', () => {
  it('gives every building a footprint and a roof', () => {
    expect(blockers).toHaveLength(layout.buildings.length);
    for (const blocker of blockers) {
      expect(blocker.top).toBeGreaterThan(2);
      expect(blocker.maxX).toBeGreaterThan(blocker.minX);
    }
  });

  it('leaves an open street alone', () => {
    const street = layout.streets[0];
    if (street === undefined) throw new Error('no street');
    const look = { x: (street.from.x + street.to.x) / 2, y: 0.6, z: street.from.z };
    expect(clearCameraFraction(blockers, look, { x: 0, y: 14, z: 0 })).toBe(1);
  });

  it('pulls the lens in when the way back runs into a facade', () => {
    const building = layout.buildings.find((item) => item.floors >= 3);
    if (building === undefined) throw new Error('no block of flats');
    /* Standing at the door, with the camera wanting to be where the
       building is: straight back through the wall. */
    const look = { x: building.entrance.x, y: 0.6, z: building.entrance.z };
    const towards = {
      x: (building.x - building.entrance.x) * 3,
      y: 6,
      z: (building.z - building.entrance.z) * 3,
    };
    const fraction = clearCameraFraction(blockers, look, towards);
    expect(fraction).toBeLessThan(1);
    expect(fraction).toBeGreaterThanOrEqual(0.28);
  });

  it('lets the camera climb over the roofs from the pavement', () => {
    const building = layout.buildings[0];
    if (building === undefined) throw new Error('no building');
    /* A raccoon on the doorstep, the camera straight up above him: the
       climb to the neighbourhood stop must not be clipped by the block he
       is standing in front of. */
    const look = { x: building.entrance.x, y: 0.6, z: building.entrance.z };
    const over = { x: 0, y: building.floors * building.floorHeight + 40, z: 0 };
    expect(clearCameraFraction(blockers, look, over)).toBe(1);
  });
});
