import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { servesOutside, streetCounterOf } from './crowdGround.js';
import { generateDistrict } from './generate.js';
import { facingRadians } from './kit.js';
import {
  CAMERA_CLEARANCE,
  cameraBlockersOf,
  clearCameraFraction,
  openView,
  outFromWall,
  type CameraBlocker,
} from './camera.js';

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
    expect(fraction).toBeGreaterThanOrEqual(0.46);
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

  it('keeps its whole length behind somebody at a shop front, along the wall and out from it', () => {
    for (const building of layout.buildings.filter(({ place }) => servesOutside(place))) {
      const { stand } = streetCounterOf(building);
      const inward = facingRadians(building.entrance.facing);
      const look = { x: stand.x, y: 1.2, z: stand.z };
      const arm = (way: number): number =>
        clearCameraFraction(blockers, look, {
          x: Math.sin(way) * 4.9,
          y: 0.95,
          z: Math.cos(way) * 4.9,
        });
      expect(arm(inward + Math.PI), `${building.id}, from the road`).toBe(1);
      expect(arm(inward + Math.PI / 2), `${building.id}, along the wall`).toBe(1);
      expect(arm(inward - Math.PI / 2), `${building.id}, along it the other way`).toBe(1);
      expect(arm(inward), `${building.id}, from inside`).toBeLessThan(0.6);
    }
  });
});

describe('the lens at a shop front', () => {
  const front: CameraBlocker = { minX: -5, maxX: 5, minZ: -10, maxZ: 0, top: 6 };
  const along = { x: -5, y: 1, z: 0 };

  it('swings out past the signs, and is where it was once he has walked off', () => {
    let last: number | undefined;
    for (let z = 0.1; z < 3; z += 0.05) {
      const look = { x: 0, y: 1.2, z };
      const lens = z + outFromWall([front], look, along).z;
      expect(lens).toBeGreaterThanOrEqual(CAMERA_CLEARANCE.signs - 1e-9);
      if (z > CAMERA_CLEARANCE.signs) expect(outFromWall([front], look, along)).toBe(along);
      /* No jump on the way: it never moves further than he does. */
      if (last !== undefined) expect(Math.abs(lens - last)).toBeLessThan(0.051);
      last = lens;
    }
  });

  it('stands clear of every shop he can be served at, looking either way along the street', () => {
    for (const building of layout.buildings.filter(({ place }) => servesOutside(place))) {
      const { stand } = streetCounterOf(building);
      const inward = facingRadians(building.entrance.facing);
      const look = { x: stand.x, y: 1.2, z: stand.z };
      for (const way of [inward + Math.PI / 2, inward - Math.PI / 2]) {
        const arm = outFromWall(blockers, look, {
          x: Math.sin(way) * 4.9,
          y: 0.95,
          z: Math.cos(way) * 4.9,
        });
        const out = -(arm.x * Math.sin(inward) + arm.z * Math.cos(inward));
        expect(out, building.id).toBeGreaterThan(0.9);
        expect(clearCameraFraction(blockers, look, arm), building.id).toBe(1);
      }
    }
  });
});

describe('how far a look goes before a wall', () => {
  const box: CameraBlocker = { minX: -2, maxX: 2, minZ: 5, maxZ: 9, top: 6 };

  it('is the distance to the front of a building, and the whole reach beside it or over it', () => {
    expect(openView([box], { x: 0, y: 1.6, z: 0 }, 0, 16)).toBeCloseTo(5, 9);
    expect(openView([box], { x: 0, y: 1.6, z: 0 }, 90, 16)).toBe(16);
    expect(openView([box], { x: 0, y: 1.6, z: 0 }, 180, 16)).toBe(16);
    expect(openView([box], { x: 3, y: 1.6, z: 0 }, 0, 16)).toBe(16);
    expect(openView([box], { x: 0, y: 7, z: 0 }, 0, 16)).toBe(16);
  });

  it('runs the length of a street', () => {
    const street = layout.streets[0];
    if (street === undefined) throw new Error('no street');
    const from = { x: street.from.x, y: 1.6, z: street.from.z + 5 };
    expect(openView(blockers, from, 0, 100)).toBe(100);
  });
});
