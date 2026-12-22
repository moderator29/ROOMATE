import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { servesOutside, streetCounterOf } from './crowdGround.js';
import { generateDistrict } from './generate.js';
import { facingRadians } from './kit.js';
import {
  cameraBlockersOf,
  clearCameraFraction,
  openCameraYaw,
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
      expect(arm(inward), `${building.id}, from inside`).toBeLessThan(0.5);
    }
  });
});

describe('the camera finds the open street', () => {
  it('looks from the road at whoever stands at a shop front, not along the wall', () => {
    for (const building of layout.buildings.filter(({ place }) => servesOutside(place))) {
      const { stand } = streetCounterOf(building);
      const inward = (building.entrance.facing * 90) % 360;
      const along = inward + 90;
      const bearing = openCameraYaw(
        blockers,
        { x: stand.x, y: 1.2, z: stand.z },
        5,
        11,
        [along, along + 90, along + 180, along + 270],
        along,
      );
      expect(bearing % 360, building.id).toBe((inward + 180) % 360);
    }
  });

  it('keeps the bearing it has while that bearing is clear', () => {
    const street = layout.streets[0];
    if (street === undefined) throw new Error('no street');
    const look = { x: (street.from.x + street.to.x) / 2, y: 0.6, z: street.from.z };
    /* The middle of a carriageway with nothing behind the lens: the
       bearing it has is already as open as a bearing gets. */
    expect(openCameraYaw(blockers, look, 14, 32, [0, 90, 180, 270], 135)).toBe(135);
  });

  it('turns to an open quarter when the one it has is a wall', () => {
    /* Hard against the front of a block, with the house bearing pointed
       straight into it: the one case the pull-in cannot fix. */
    const building = layout.buildings.find((item) => item.floors >= 4);
    if (building === undefined) throw new Error('no block of flats');
    const towards = Math.atan2(building.x - building.entrance.x, building.z - building.entrance.z);
    const into = (towards * 180) / Math.PI;
    const look = { x: building.entrance.x, y: 0.6, z: building.entrance.z };
    const chosen = openCameraYaw(
      blockers,
      look,
      18,
      26,
      [into, into + 90, into + 180, into + 270],
      into,
    );
    expect(chosen).not.toBe(into);
  });
});

describe('the lens does not skim roofs', () => {
  /*
   * A single-storey shop: 3.1 m of wall and a shallow pitch on top. The
   * founder's frame of 8 December has one of these a metre under the lens,
   * filling a corner — the camera was "outside" it and still inside the
   * architecture.
   */
  const shop: CameraBlocker = { minX: -6, maxX: 6, minZ: -6, maxZ: 6, top: 3.65 };

  it('counts flying a metre over a shop roof as blocked', () => {
    const clear = clearCameraFraction([shop], { x: 0, y: 0.9, z: 14 }, { x: 0, y: 3.8, z: -14 });
    expect(clear).toBeLessThan(1);
  });

  it('still lets the high stops look down on a six-storey block', () => {
    const block: CameraBlocker = { minX: -6, maxX: 6, minZ: -6, maxZ: 6, top: 19.2 };
    const clear = clearCameraFraction([block], { x: 0, y: 0.9, z: 40 }, { x: 0, y: 46, z: -40 });
    expect(clear).toBe(1);
  });
});
