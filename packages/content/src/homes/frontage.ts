/**
 * Each house's frontage and garden, as Lane 28's planting API reads them
 * (`packages/world/src/landscape`, `plantSlot` and its `Keepouts`).
 *
 * In the home's own plan metres: (0, 0) is the north-west corner of the
 * ground floor, the plan runs to `width` east and `depth` south, and the
 * garden lies outside it. Lane 10's shells and Lane 28's planting both read
 * this, so a hedge never grows across a door and a tree never stands on a
 * path. The neat-street ruling ("organized neat street") is kept by giving
 * every house on a close the same rhythm: a path straight to the door, a
 * bed either side of it, a lawn behind, one tree.
 */

import { GLASSHOUSE, GLASSHOUSE_DOOR } from './glasshouse.js';
import { DUPLEX_DOOR, DUPLEX_GROUND } from './larkhill-duplex.js';

/** A rectangle in plan metres, the shape the planting API calls `Bounds`. */
export interface PlanBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** One planting slot, in the shape `plantSlot` takes. */
export interface GardenSlot {
  readonly kind: 'tree-pit' | 'planter' | 'pot' | 'bed';
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

export interface HomeFrontage {
  /** The ground-floor interior this garden belongs to. */
  readonly interiorId: string;
  /** The house itself: nothing grows inside it. */
  readonly footprint: PlanBounds;
  /** Just outside each door: a clear circle is kept in front of it. */
  readonly doors: readonly { readonly x: number; readonly z: number }[];
  /** The path and the drive: walked and driven on, so kept clear. */
  readonly openings: readonly PlanBounds[];
  /** The lawn, behind the house. */
  readonly lawn: PlanBounds;
  readonly slots: readonly GardenSlot[];
}

/** How far a door's clear circle stands out from the wall, metres. */
const DOORSTEP = 0.9;
/** The front path: as wide as a door and a half, out to the pavement. */
const PATH = { width: 1.4, length: 6 } as const;

/** A house with its door on the west wall: the path runs west from it. */
function westFrontage(
  interiorId: string,
  width: number,
  depth: number,
  door: { readonly z: number },
  drive: PlanBounds,
): HomeFrontage {
  const path: PlanBounds = {
    minX: -PATH.length,
    maxX: 0,
    minZ: door.z - PATH.width / 2,
    maxZ: door.z + PATH.width / 2,
  };
  return {
    interiorId,
    footprint: { minX: 0, maxX: width, minZ: 0, maxZ: depth },
    doors: [{ x: -DOORSTEP, z: door.z }],
    openings: [path, drive],
    lawn: { minX: 0, maxX: width, minZ: -8, maxZ: -0.6 },
    slots: [
      {
        kind: 'bed',
        id: `${interiorId}-bed-north`,
        x: -3.2,
        z: (path.minZ + 0.4) / 2,
        width: 4.6,
        depth: Math.max(1, path.minZ - 0.8),
      },
      {
        kind: 'bed',
        id: `${interiorId}-bed-south`,
        x: -3.2,
        z: (path.maxZ + depth) / 2,
        width: 4.6,
        depth: Math.max(1, depth - path.maxZ - 0.6),
      },
      {
        kind: 'tree-pit',
        id: `${interiorId}-tree`,
        x: width * 0.7,
        z: -4.5,
        width: 1.6,
        depth: 1.6,
      },
      {
        kind: 'pot',
        id: `${interiorId}-pot-door`,
        x: -0.6,
        z: door.z + 1.2,
        width: 0.6,
        depth: 0.6,
      },
    ],
  };
}

export const HOME_FRONTAGES: readonly HomeFrontage[] = [
  westFrontage(GLASSHOUSE.id, GLASSHOUSE.width, GLASSHOUSE.depth, GLASSHOUSE_DOOR, {
    minX: 2,
    maxX: 5.5,
    minZ: GLASSHOUSE.depth,
    maxZ: GLASSHOUSE.depth + 6,
  }),
  westFrontage(DUPLEX_GROUND.id, DUPLEX_GROUND.width, DUPLEX_GROUND.depth, DUPLEX_DOOR, {
    minX: 7.5,
    maxX: 11,
    minZ: DUPLEX_GROUND.depth,
    maxZ: DUPLEX_GROUND.depth + 6,
  }),
];

export function frontageOf(interiorId: string): HomeFrontage | undefined {
  return HOME_FRONTAGES.find((frontage) => frontage.interiorId === interiorId);
}
