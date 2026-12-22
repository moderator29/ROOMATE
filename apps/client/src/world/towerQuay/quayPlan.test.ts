import { describe, expect, it } from 'vitest';
import {
  QUAY_PLAN,
  TOWER_QUAY_KIT,
  TOWER_QUAY_PLOTS,
  TOWER_QUAY_ROADS,
  TOWER_QUAY_SPOTS,
  TOWER_QUAY_TOWERS,
} from '@roomate/content';
import { addKitBuilding, kitBatches } from '../kit/kitBuilding.ts';
import { layoutRoads } from '../road/layout.ts';
import {
  corridorHalf,
  quayBenches,
  quayFootprint,
  quayKitPlan,
  quayObstacles,
  quayPeople,
  QUAY_SEAT,
  quayTowerBoxes,
} from './quayPlan.ts';

const Q = QUAY_PLAN;

/** Whether a point is on a carriageway or its pavements. */
function inRoadCorridor(x: number, z: number, margin: number): boolean {
  if (Math.abs(z - Q.boulevardZ) < corridorHalf('main') - margin) return true;
  const lane = corridorHalf('commercial') - margin;
  if (z > -30 && (Math.abs(x - Q.plumbLaneX) < lane || Math.abs(x - Q.halyardStreetX) < lane)) {
    return true;
  }
  return false;
}

describe('Tower Quay', () => {
  it('builds no building on a road, a pavement, the square or the quay walk', () => {
    for (const plot of TOWER_QUAY_PLOTS) {
      const f = quayFootprint(plot);
      for (const [x, z] of [
        [f.minX, f.minZ],
        [f.maxX, f.minZ],
        [f.minX, f.maxZ],
        [f.maxX, f.maxZ],
      ] as const) {
        expect(inRoadCorridor(x, z, 0.15), `${plot.id} stands in a road`).toBe(false);
        expect(z, `${plot.id} stands on the quay walk`).toBeGreaterThanOrEqual(Q.quay.fromZ);
        const p = Q.plaza;
        const onSquare = x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ;
        expect(onSquare, `${plot.id} stands on the square`).toBe(false);
      }
    }
  });

  it('keeps every building clear of every other', () => {
    const feet = TOWER_QUAY_PLOTS.map((plot) => ({ id: plot.id, ...quayFootprint(plot) }));
    for (const a of feet) {
      for (const b of feet) {
        if (a.id >= b.id) continue;
        const apart =
          a.maxX <= b.minX + 0.01 ||
          b.maxX <= a.minX + 0.01 ||
          a.maxZ <= b.minZ + 0.01 ||
          b.maxZ <= a.minZ + 0.01;
        expect(apart, `${a.id} overlaps ${b.id}`).toBe(true);
      }
    }
  });

  it('stands its near towers on a podium and inside it', () => {
    for (const tower of TOWER_QUAY_TOWERS.filter((candidate) => candidate.near)) {
      const podium = TOWER_QUAY_PLOTS.map(quayFootprint).find(
        (f) => tower.x > f.minX && tower.x < f.maxX && tower.z > f.minZ && tower.z < f.maxZ,
      );
      expect(podium, `${tower.id} has no podium`).toBeDefined();
      if (podium === undefined) continue;
      expect(tower.x - tower.width / 2).toBeGreaterThanOrEqual(podium.minX);
      expect(tower.x + tower.width / 2).toBeLessThanOrEqual(podium.maxX);
      expect(tower.z - tower.depth / 2).toBeGreaterThanOrEqual(podium.minZ);
      expect(tower.z + tower.depth / 2).toBeLessThanOrEqual(podium.maxZ);
    }
    expect(quayTowerBoxes().length).toBeGreaterThan(TOWER_QUAY_TOWERS.length);
  });

  it('lays its roads out: two signalled junctions on the boulevard', () => {
    const roads = layoutRoads(TOWER_QUAY_ROADS);
    expect(roads.segments.length).toBe(TOWER_QUAY_ROADS.segments.length);
    const signalled = TOWER_QUAY_ROADS.nodes.filter((node) => node.control === 'signals');
    expect(signalled.map((node) => node.id)).toEqual(['tq-plumb', 'tq-halyard']);
  });

  it('puts every spot a raccoon can use where a raccoon can stand', () => {
    const obstacles = quayObstacles();
    for (const spot of TOWER_QUAY_SPOTS) {
      /* Somewhere within reach of it is free to stand: try the spot and a ring round it. */
      const free = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => {
        const turn = (k / 8) * Math.PI * 2;
        const x = spot.x + Math.sin(turn) * spot.reach * 0.6;
        const z = spot.z + Math.cos(turn) * spot.reach * 0.6;
        const a = obstacles.arena;
        if (x < a.minX + 0.3 || x > a.maxX - 0.3 || z < a.minZ + 0.3 || z > a.maxZ - 0.3)
          return false;
        return obstacles.boxes.every(
          (b) => x < b.minX - 0.3 || x > b.maxX + 0.3 || z < b.minZ - 0.3 || z > b.maxZ + 0.3,
        );
      });
      expect(free, `${spot.id} cannot be reached`).toBe(true);
    }
    expect(TOWER_QUAY_SPOTS.length).toBeGreaterThanOrEqual(3);
  });

  it('arrives on a pavement, clear of every building', () => {
    const a = Q.arrival;
    expect(inRoadCorridor(a.x, a.z, 0)).toBe(true);
    expect(Math.abs(a.z - Q.boulevardZ)).toBeGreaterThan(corridorHalf('main') - 4);
    for (const plot of TOWER_QUAY_PLOTS) {
      const f = quayFootprint(plot);
      const inside = a.x > f.minX && a.x < f.maxX && a.z > f.minZ && a.z < f.maxZ;
      expect(inside).toBe(false);
    }
  });

  it('cuts its seats for raccoons, and seats its sitters on them', () => {
    expect(QUAY_SEAT.top).toBeLessThanOrEqual(0.32);
    expect(QUAY_SEAT.depth).toBeLessThanOrEqual(0.38);
    expect(quayBenches().length).toBeGreaterThan(10);
    for (const person of quayPeople()) {
      if (person.activity === 'sitting') expect(person.seatY).toBe(QUAY_SEAT.top);
    }
    expect(quayPeople().length).toBeGreaterThan(30);
  });

  it('builds the whole district inside its triangle budget at the far level', () => {
    const plan = quayKitPlan();
    expect(new Set(plan.signs.map((sign) => sign.name)).size).toBe(plan.signs.length);
    const count = (full: boolean): number => {
      const batches = kitBatches();
      for (const plot of plan.plots) addKitBuilding(batches, plot, TOWER_QUAY_KIT, full);
      let triangles = 0;
      for (const batch of Object.values(batches)) {
        const geometry = batch.build();
        if (geometry === null) continue;
        triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
        geometry.dispose();
      }
      return triangles;
    };
    const far = count(false);
    const near = count(true);
    expect(far).toBeLessThan(near * 0.4);
    expect(far).toBeLessThan(TOWER_QUAY_KIT.budget.triangles * 0.25);
  });
});
