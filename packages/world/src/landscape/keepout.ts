/**
 * Whether a plant stands clear of the road, the doors and the walls.
 *
 * The founder's list for landscaping (14 December): "avoid objects
 * intersecting buildings or roads" and "avoid trees floating above the
 * ground". These are the checks behind the first. Every placement rule runs
 * its records through `clearOf` before it returns them, and the tests in
 * `landscape.test.ts` throw every rule at a street full of keepouts.
 */

import { PLANTING_RULES, isLinear, speciesOf } from '@roomate/content';
import type { Bounds } from '../district/types.js';
import type { Keepouts, PlantRecord, Point } from './types.js';

/**
 * Street level, give or take a raised paving or a kerb: a plant this close
 * to 0 stands on the ground and is tested against the street's keepouts.
 */
export const GROUND_BAND = 0.5;

export function atGround(y: number): boolean {
  return Math.abs(y) < GROUND_BAND;
}

/** Metres from a point to a rectangle; 0 inside it. */
export function distanceToBounds(point: Point, box: Bounds): number {
  const dx = Math.max(box.minX - point.x, 0, point.x - box.maxX);
  const dz = Math.max(box.minZ - point.z, 0, point.z - box.maxZ);
  return Math.hypot(dx, dz);
}

/** The nearest of a list of rectangles, and how far it is. */
export function nearestBounds(
  point: Point,
  boxes: readonly Bounds[],
): { readonly box: Bounds; readonly distance: number } | null {
  let best: { box: Bounds; distance: number } | null = null;
  for (const box of boxes) {
    const distance = distanceToBounds(point, box);
    if (best === null || distance < best.distance) best = { box, distance };
  }
  return best;
}

/** Points along a hedge, every 0.3 m, both ends included. */
export function pointsAlong(record: PlantRecord): readonly Point[] {
  const length = record.length ?? 0;
  const steps = Math.max(1, Math.ceil(length / 0.3));
  const cos = Math.cos(record.rotationY);
  const sin = Math.sin(record.rotationY);
  const out: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = -length / 2 + (length * i) / steps;
    out.push({ x: record.x + u * cos, z: record.z - u * sin });
  }
  return out;
}

/**
 * Where a tree's crown sits, seen from above: its centre after the lean,
 * and its radius.
 */
export function crownOf(record: PlantRecord): { readonly at: Point; readonly radius: number } {
  const species = speciesOf(record.species);
  const crownMiddle = record.height * (species.clearStem + (1 - species.clearStem) / 2);
  const shift = Math.sin(record.lean) * crownMiddle;
  return {
    at: {
      x: record.x + Math.sin(record.leanToward) * shift,
      z: record.z + Math.cos(record.leanToward) * shift,
    },
    radius: record.spread / 2,
  };
}

/** Trees have crowns that can meet a wall above head height; shrubs do not. */
export function hasCrown(record: PlantRecord): boolean {
  const form = speciesOf(record.species).form;
  return form === 'broadleaf' || form === 'canopy' || form === 'conifer' || form === 'palm';
}

/**
 * How much of a crown may reach past a wall line: none. A crown is allowed
 * to come within this share of its radius of a wall, because the outer
 * leaves of a real street tree brush a facade without going through it.
 */
export const CROWN_TOUCH = 0.85;

/** True when the record keeps off every road, opening, door and wall. */
export function clearOf(record: PlantRecord, keepouts: Keepouts): boolean {
  const species = speciesOf(record.species);
  const reach = isLinear(species.form) ? record.spread / 2 : species.clearance;
  const ground = isLinear(species.form) ? pointsAlong(record) : [record];

  /* On a roof, a podium or a balcony the plant stands on a building, so
     footprints and the street's carriageways do not apply; a roof's own
     lift lobby, stair head and paths still do, and the caller passes them
     as `doors` and `openings` at that level. */
  const elevated = !atGround(record.y);
  for (const point of ground) {
    if (!elevated) {
      for (const road of keepouts.roads) {
        if (distanceToBounds(point, road) < reach) return false;
      }
      for (const wall of keepouts.footprints) {
        if (distanceToBounds(point, wall) < reach) return false;
      }
    }
    for (const opening of keepouts.openings) {
      if (distanceToBounds(point, opening) < reach) return false;
    }
    for (const door of keepouts.doors) {
      if (Math.hypot(door.x - point.x, door.z - point.z) < reach + PLANTING_RULES.doorClear) {
        return false;
      }
    }
  }
  if (!elevated && hasCrown(record)) {
    const crown = crownOf(record);
    for (const wall of keepouts.footprints) {
      if (distanceToBounds(crown.at, wall) < crown.radius * CROWN_TOUCH) return false;
    }
  }
  return true;
}

/** Keep only the records that stand clear. */
export function filterClear(
  records: readonly PlantRecord[],
  keepouts: Keepouts,
): readonly PlantRecord[] {
  return records.filter((record) => clearOf(record, keepouts));
}

/** Half the side of the box a trunk blocks, at least: a raccoon's shoulder clears it. */
const TRUNK_HALF_MIN = 0.22;

/**
 * What planting stops a walker with, as boxes for the existing collision
 * path (`obstacles.boxes`). A tree blocks at its trunk, not its crown, so a
 * player walks under the canopy; a hedge blocks along its run; a planter at
 * street level blocks as its box. Low plants, tree pits and anything up on
 * a roof or a balcony block nothing here (a roof has its own floor).
 */
export function plantObstacles(plants: readonly PlantRecord[]): readonly Bounds[] {
  const out: Bounds[] = [];
  const around = (x: number, z: number, halfX: number, halfZ: number): Bounds => ({
    minX: x - halfX,
    maxX: x + halfX,
    minZ: z - halfZ,
    maxZ: z + halfZ,
  });
  for (const plant of plants) {
    if (!atGround(plant.y)) continue;
    const species = speciesOf(plant.species);
    if (plant.planterBox !== undefined) {
      const b = plant.planterBox;
      out.push(around(b.x, b.z, b.width / 2, b.depth / 2));
      continue;
    }
    if (plant.container === 'planter' || plant.container === 'pot' || (plant.soil ?? 0) > 0) {
      const half = Math.min(0.8, Math.max(0.3, plant.spread * 0.28));
      out.push(around(plant.x, plant.z, half, half));
      continue;
    }
    if (!species.solid) continue;
    if (isLinear(species.form)) {
      const ends = pointsAlong(plant);
      const first = ends[0];
      const last = ends[ends.length - 1];
      if (first === undefined || last === undefined) continue;
      const half = plant.spread / 2;
      out.push({
        minX: Math.min(first.x, last.x) - half,
        maxX: Math.max(first.x, last.x) + half,
        minZ: Math.min(first.z, last.z) - half,
        maxZ: Math.max(first.z, last.z) + half,
      });
      continue;
    }
    const half = Math.max(
      TRUNK_HALF_MIN,
      species.trunkRadius * 1.4 * (plant.spread / ((species.spread[0] + species.spread[1]) / 2)),
    );
    out.push(around(plant.x, plant.z, half, half));
  }
  return out;
}
