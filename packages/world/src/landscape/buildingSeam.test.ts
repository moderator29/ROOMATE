import { describe, expect, it } from 'vitest';
import { speciesOf } from '@roomate/content';
import type { Bounds } from '../district/types.js';
import { distanceToBounds, pointsAlong } from './keepout.js';
import { keepoutsOfBuilding, plantBuilding, type BuildingForPlanting } from './buildingSeam.js';

const box = (minX: number, maxX: number, minZ: number, maxZ: number): Bounds => ({
  minX,
  maxX,
  minZ,
  maxZ,
});

/** A small tower on a lot: a ground lobby, one lift stopping at 0 and 18, a roof terrace at 18. */
const TOWER: BuildingForPlanting = {
  colliders: [box(-8, 8, 0, 12)],
  doors: [{ x: 0, z: -0.3, rotationY: Math.PI, width: 2 }],
  access: [{ kind: 'path', x: 0, z: -6, width: 2, rotationY: Math.PI }],
  lifts: [
    {
      x: 4,
      z: 6,
      rotationY: Math.PI,
      landing: 1,
      door: { width: 1.1 },
      stops: [{ y: 0 }, { y: 18 }],
    },
  ],
  lobbies: [{ bounds: box(-3, 3, 0, 4), y0: 0, y1: 4 }],
  planting: [
    { id: 'front-bed', kind: 'bed', bounds: box(-8, 8, -3, -1), y: 0 },
    { id: 'roof-bed', kind: 'bed', bounds: box(-8, 8, 1, 5), y: 18 },
    { id: 'lot-hedge', kind: 'hedge', bounds: box(-12, 12, -6.5, -5.7), y: 0 },
    { id: 'lot-tree', kind: 'tree', bounds: box(-12, -10, -3, -1), y: 0 },
    { id: 'roof-planter', kind: 'planter', bounds: box(-6, -3.6, 8, 9), y: 18 },
  ],
};

describe("Lane 10's buildings, planted", () => {
  const { plants } = plantBuilding(TOWER, 'temperate');
  const ground = keepoutsOfBuilding(TOWER, 0);
  const roof = keepoutsOfBuilding(TOWER, 18);

  it('fills every kind of slot the kit leaves', () => {
    for (const id of ['front-bed', 'roof-bed', 'lot-hedge', 'lot-tree', 'roof-planter']) {
      expect(
        plants.some((p) => p.id.startsWith(id)),
        id,
      ).toBe(true);
    }
  });

  it('keeps the door, the path mouth and the lobby clear on the ground', () => {
    for (const p of plants.filter((r) => r.y === 0)) {
      const points = speciesOf(p.species).form === 'hedge' ? pointsAlong(p) : [p];
      for (const point of points) {
        expect(Math.hypot(point.x, point.z + 0.3), `${p.id} on the door`).toBeGreaterThan(2);
        for (const opening of ground.openings) {
          expect(distanceToBounds(point, opening), `${p.id} in an opening`).toBeGreaterThan(0);
        }
      }
    }
    /* The hedge is broken where the path comes in. */
    const hedge = plants.filter((p) => p.id.startsWith('lot-hedge'));
    expect(hedge.some((m) => Math.abs(m.x) < 1)).toBe(false);
  });

  it('keeps the lift landing clear on the roof, and plants the roof at its own level', () => {
    const landing = roof.openings[roof.openings.length - 1];
    if (landing === undefined) throw new Error('the lift stops at the roof');
    expect(landing.maxZ).toBeLessThan(6);
    for (const p of plants.filter((r) => r.id.startsWith('roof'))) {
      expect(p.y).toBe(18);
      expect(distanceToBounds(p, landing), `${p.id} on the lift landing`).toBeGreaterThan(0);
    }
  });

  it('does not keep the ground lobby out of the roof, nor the roof landing out of the ground', () => {
    expect(roof.openings.some((o) => o.minX === -3 && o.maxZ === 4)).toBe(false);
    expect(roof.footprints).toEqual([]);
    expect(ground.footprints).toEqual(TOWER.colliders);
  });

  it("does not keep planting off the kit's own stand-in hedge and trunk colliders", () => {
    const withStandIns: BuildingForPlanting = {
      ...TOWER,
      colliders: [...TOWER.colliders, box(-12, 12, -6.5, -5.7), box(-11.2, -10.8, -2.2, -1.8)],
    };
    expect(keepoutsOfBuilding(withStandIns, 0).footprints).toEqual(TOWER.colliders);
    const planted = plantBuilding(withStandIns, 'temperate').plants;
    expect(planted.some((p) => p.id.startsWith('lot-hedge'))).toBe(true);
    expect(planted.some((p) => p.id.startsWith('lot-tree'))).toBe(true);
  });
});
