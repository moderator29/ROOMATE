import { describe, expect, it } from 'vitest';
import {
  APARTMENT_TOWER,
  BLOCK_SIX,
  BOSS_DUPLEX,
  BUILDING_DESIGNS,
  BUNGALOW_PAVILION,
  BUNGALOW_SLAB,
  VILLA_TIMBER,
  CAR_PARK,
  DUPLEX_STACK,
  SKYLINE_BAND,
  STOREY_HEIGHT,
  TOWER_GLASS,
  designHeight,
  type BuildingDesign,
  type KitTier,
} from '@roomate/content';
import { assembleBuilding, buildingObstacles } from './assemble.js';
import { subtract } from './parking.js';
import { skylineStandIns } from './skyline.js';
import type { BuildingPlacement, KitParts } from './types.js';

const TIERS: readonly KitTier[] = ['near', 'mid', 'far'];

function at(design: BuildingDesign, facing: 0 | 1 | 2 | 3 = 0): BuildingPlacement {
  return { id: `t-${design.id}`, design, x: 10, z: -4, facing };
}

/** Triangles the client will draw for these parts (boxes without bottoms are counted whole). */
function triangles(parts: KitParts): number {
  return (
    parts.boxes.length * 12 +
    parts.cylinders.length * 36 +
    parts.blobs.length * 320 +
    parts.quads.length * 2
  );
}

describe('building kit designs', () => {
  it('stack storeys to the heights the brief sets', () => {
    expect(STOREY_HEIGHT.residential).toBe(3);
    expect(STOREY_HEIGHT.office).toBe(3.5);
    expect(STOREY_HEIGHT.shop).toBe(4.5);
    expect(designHeight(BLOCK_SIX)).toBeCloseTo(4.5 + 5 * 3, 5);
    expect(designHeight(TOWER_GLASS)).toBeGreaterThan(100);
    expect(designHeight(DUPLEX_STACK)).toBeCloseTo(6, 5);
  });

  it('registers every design by its own id', () => {
    for (const [id, design] of Object.entries(BUILDING_DESIGNS)) expect(design.id).toBe(id);
  });

  it('keeps every volume on its lot', () => {
    for (const design of Object.values(BUILDING_DESIGNS)) {
      for (const volume of design.volumes) {
        expect(volume.x).toBeGreaterThanOrEqual(-design.lot.width / 2 - 1e-6);
        expect(volume.x + volume.width).toBeLessThanOrEqual(design.lot.width / 2 + 1e-6);
        expect(volume.z).toBeGreaterThanOrEqual(-design.lot.depth - 1e-6);
        expect(volume.z + volume.depth).toBeLessThanOrEqual(1e-6);
      }
    }
  });
});

describe('assembleBuilding', () => {
  it('is deterministic', () => {
    expect(assembleBuilding(at(BLOCK_SIX), 'near')).toEqual(
      assembleBuilding(at(BLOCK_SIX), 'near'),
    );
  });

  it('draws less the further away it is', () => {
    for (const design of Object.values(BUILDING_DESIGNS)) {
      const [near, mid, far] = TIERS.map((tier) =>
        triangles(assembleBuilding(at(design), tier).parts),
      );
      expect(mid).toBeLessThan(near ?? 0);
      expect(far).toBeLessThan(mid ?? 0);
    }
  });

  it('keeps a house inside the research budget and a tower far tier tiny', () => {
    expect(triangles(assembleBuilding(at(DUPLEX_STACK), 'near').parts)).toBeLessThan(12_000);
    expect(triangles(assembleBuilding(at(DUPLEX_STACK), 'mid').parts)).toBeLessThan(4_000);
    expect(triangles(assembleBuilding(at(TOWER_GLASS), 'far').parts)).toBeLessThan(300);
  });

  it('has the same doors, parking and shopfronts at every tier', () => {
    for (const design of Object.values(BUILDING_DESIGNS)) {
      const near = assembleBuilding(at(design), 'near');
      for (const tier of ['mid', 'far'] as const) {
        const other = assembleBuilding(at(design), tier);
        expect(other.doors.map((door) => door.id).sort()).toEqual(
          near.doors.map((door) => door.id).sort(),
        );
        expect(other.parking.length).toBe(near.parking.length);
        expect(other.shopfronts.length).toBe(near.shopfronts.length);
      }
    }
  });

  it('gives every design a way in', () => {
    for (const design of Object.values(BUILDING_DESIGNS)) {
      expect(assembleBuilding(at(design), 'far').doors.length).toBeGreaterThan(0);
    }
  });

  it('publishes a shopfront slot for each shop bay, with the fascia above the glazing', () => {
    const block = assembleBuilding(at(BLOCK_SIX), 'near');
    /* Shop 1 is on the corner: it has a window on the side street too. */
    expect(block.shopfronts.map((slot) => slot.opens).sort()).toEqual([
      'shop-1',
      'shop-1',
      'shop-2',
      'shop-3',
    ]);
    for (const slot of block.shopfronts) {
      expect(slot.fascia.y).toBeGreaterThan(slot.glazing.y + slot.glazing.height / 2 - 1e-6);
      expect(slot.door.width).toBeLessThan(slot.glazing.width);
      expect(slot.ceiling).toBeGreaterThan(2.5);
    }
  });

  it('marks the car park bays on every level and leaves its decks walkable', () => {
    const park = assembleBuilding(at(CAR_PARK), 'far');
    const levels = new Set(park.parking.map((slot) => Math.round(slot.y)));
    expect(levels.size).toBe(5);
    expect(park.parking.length).toBeGreaterThan(150);
    expect(park.doors.some((door) => door.kind === 'vehicle')).toBe(true);
  });

  it('turns with its placement: a quarter turn swaps the collider sides', () => {
    const straight = buildingObstacles([at(DUPLEX_STACK, 0)]);
    const turned = buildingObstacles([at(DUPLEX_STACK, 1)]);
    const extent = (list: typeof straight): { x: number; z: number } => ({
      x: Math.max(...list.map((b) => b.maxX)) - Math.min(...list.map((b) => b.minX)),
      z: Math.max(...list.map((b) => b.maxZ)) - Math.min(...list.map((b) => b.minZ)),
    });
    expect(extent(turned).x).toBeCloseTo(extent(straight).z, 5);
    expect(extent(turned).z).toBeCloseTo(extent(straight).x, 5);
  });

  it('puts every door on the lot', () => {
    for (const design of Object.values(BUILDING_DESIGNS)) {
      const built = assembleBuilding(at(design, 3), 'near');
      for (const door of built.doors) {
        expect(door.x).toBeGreaterThanOrEqual(built.lot.minX - 1e-6);
        expect(door.x).toBeLessThanOrEqual(built.lot.maxX + 1e-6);
        expect(door.z).toBeGreaterThanOrEqual(built.lot.minZ - 1e-6);
        expect(door.z).toBeLessThanOrEqual(built.lot.maxZ + 1e-6);
      }
    }
  });

  it('lists a floor shell for every storey', () => {
    const block = assembleBuilding(at(BLOCK_SIX), 'far');
    const storeys = BLOCK_SIX.volumes.reduce((sum, volume) => sum + volume.storeys.length, 0);
    expect(block.floors.length).toBe(storeys);
  });
});

describe('the residential showcase', () => {
  it('publishes planting slots for Lane 28 on the ground and on the roofs', () => {
    const tower = assembleBuilding(at(APARTMENT_TOWER), 'far');
    expect(tower.planting.some((slot) => slot.kind === 'planter' && slot.y > 70)).toBe(true);
    const villa = assembleBuilding(at(VILLA_TIMBER), 'near');
    expect(villa.planting.some((slot) => slot.kind === 'tree')).toBe(true);
    expect(villa.planting.some((slot) => slot.kind === 'planter' && slot.y > 2.9)).toBe(true);
  });

  it('marks where each lot meets the road for Lane 21', () => {
    const boss = assembleBuilding(at(BOSS_DUPLEX), 'far');
    expect(boss.access.map((mouth) => mouth.kind).sort()).toEqual(['drive', 'path']);
    for (const mouth of boss.access) expect(mouth.z).toBeCloseTo(-4, 5);
  });

  it('gives the five homes five different silhouettes', () => {
    const heights = [BUNGALOW_SLAB, DUPLEX_STACK, BOSS_DUPLEX, APARTMENT_TOWER].map((design) =>
      designHeight(design),
    );
    expect(new Set(heights.map((h) => Math.round(h))).size).toBe(heights.length);
    expect(designHeight(APARTMENT_TOWER)).toBeGreaterThan(80);
    expect(designHeight(BUNGALOW_PAVILION)).toBeLessThan(4);
  });

  it('puts the penthouse on top, with its own door', () => {
    const tower = assembleBuilding(at(APARTMENT_TOWER), 'far');
    const top = tower.floors.filter((floor) => floor.volume === 'penthouse');
    expect(top.length).toBe(2);
    expect(Math.min(...top.map((floor) => floor.y))).toBeGreaterThan(70);
    expect(
      tower.doors.some((door) => door.id.endsWith('penthouse') || door.opens === 'penthouse'),
    ).toBe(true);
  });
});

describe('subtract', () => {
  it('cuts a hole out of a rectangle and keeps the area', () => {
    const pieces = subtract({ x0: 0, x1: 10, z0: 0, z1: 10 }, [{ x0: 2, x1: 4, z0: 3, z1: 7 }]);
    const area = pieces.reduce((sum, p) => sum + (p.x1 - p.x0) * (p.z1 - p.z0), 0);
    expect(area).toBeCloseTo(100 - 8, 5);
  });
});

describe('skylineStandIns', () => {
  it('stays inside its band and is cheap', () => {
    const parts = skylineStandIns({
      x: 0,
      z: 0,
      inner: 260,
      outer: 1500,
      count: SKYLINE_BAND.count,
      seed: 's',
    });
    for (const box of parts.boxes) {
      const r = Math.hypot(box.x, box.z);
      expect(r).toBeGreaterThan(260 - 60);
      expect(r).toBeLessThan(1500 + 60);
    }
    expect(triangles(parts)).toBeLessThan(10_000);
    expect(Math.max(...parts.boxes.map((box) => box.y + box.sy / 2))).toBeLessThanOrEqual(
      SKYLINE_BAND.tallMax * 1.2,
    );
  });
});
