/**
 * Keeping the lens out of the walls, outdoors.
 *
 * Indoors the flat solves this with arithmetic: its walls are a known
 * height, so a camera that is high enough is clear of all of them. A street
 * is not like that. The blocks are six storeys, they stand on both sides,
 * and the camera sits behind the raccoon at a fixed bearing — so walking to
 * the wrong end of a pavement put the lens inside a facade and the frame
 * became a dark wall with a tree in it. That is what
 * `docs/screens/street/night-market-stalls-844x390.png` is a picture of, and
 * it is `CLAUDE.md` §13: the camera never clips through walls.
 *
 * The fix is the oldest one there is: walk out from the player towards where
 * the camera wants to be, and stop at the last point you can still see them
 * from. Pure, cheap — a handful of box tests against the buildings near the
 * player — and no three.js, so it is a unit test rather than a screenshot.
 */

import type { DistrictLayout } from './types.js';

/** A building, as the camera sees it: a footprint with a height on it. */
export interface CameraBlocker {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Metres above the ground. Above this the camera is over the roof. */
  readonly top: number;
}

/** Every building in the district, as a box the camera must stay out of. */
export function cameraBlockersOf(layout: DistrictLayout): readonly CameraBlocker[] {
  return layout.buildings.map((building) => ({
    minX: building.x - building.width / 2,
    maxX: building.x + building.width / 2,
    minZ: building.z - building.depth / 2,
    maxZ: building.z + building.depth / 2,
    top: building.floors * building.floorHeight,
  }));
}

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

function inside(blocker: CameraBlocker, point: Point3, margin: number): boolean {
  return (
    point.y < blocker.top + margin &&
    point.x > blocker.minX - margin &&
    point.x < blocker.maxX + margin &&
    point.z > blocker.minZ - margin &&
    point.z < blocker.maxZ + margin
  );
}

/** How far from a footprint a camera has to stay, and how finely to look. */
export const CAMERA_CLEARANCE = {
  /** Metres of air between the lens and a wall. */
  margin: 0.6,
  /** Steps along the way out. Eight is a pace and a half at a wide stop. */
  samples: 10,
  /** The camera never collapses onto the raccoon's head, whatever is near. */
  leastFraction: 0.28,
} as const;

/**
 * How much of the camera's wanted offset is actually clear, 0 to 1.
 *
 * Marches from the player outwards and stops at the step before the first
 * one that is inside a building. The caller multiplies its offset by this,
 * so a camera that would have ended up in a facade simply comes in closer —
 * continuously, so walking past a corner is a push-in rather than a cut.
 */
export function clearCameraFraction(
  blockers: readonly CameraBlocker[],
  look: Point3,
  offset: Point3,
  clearance: typeof CAMERA_CLEARANCE = CAMERA_CLEARANCE,
): number {
  if (blockers.length === 0) return 1;
  /* Only what is near enough to be in the way: a district is 118 buildings
     and the camera is never more than a block from the player. */
  const reach = Math.hypot(offset.x, offset.z) + clearance.margin * 2;
  const near = blockers.filter(
    (blocker) =>
      look.x > blocker.minX - reach &&
      look.x < blocker.maxX + reach &&
      look.z > blocker.minZ - reach &&
      look.z < blocker.maxZ + reach,
  );
  if (near.length === 0) return 1;

  let clear = 1;
  for (let step = 1; step <= clearance.samples; step += 1) {
    const t = step / clearance.samples;
    const at: Point3 = {
      x: look.x + offset.x * t,
      y: look.y + offset.y * t,
      z: look.z + offset.z * t,
    };
    if (near.some((blocker) => inside(blocker, at, clearance.margin))) {
      clear = (step - 1) / clearance.samples;
      break;
    }
  }
  return Math.max(clearance.leastFraction, clear);
}
