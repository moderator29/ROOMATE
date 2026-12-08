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
  /**
   * The camera never collapses onto the raccoon's head, whatever is near.
   *
   * At 0.28 a street of parked cars filled the frame with their roofs: the
   * lens came in so far that the nearest vehicle was most of the picture.
   * Just under half the framed distance is close enough to clear a facade
   * and far enough that the street is still the subject.
   */
  leastFraction: 0.46,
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

const DEG = Math.PI / 180;

/** Where a camera at this bearing and pitch sits, relative to its subject. */
export function yawOffset(distance: number, pitchDegrees: number, yawDegrees: number): Point3 {
  const pitch = pitchDegrees * DEG;
  const yaw = yawDegrees * DEG;
  const flat = Math.cos(pitch) * distance;
  return { x: Math.sin(yaw) * flat, y: Math.sin(pitch) * distance, z: Math.cos(yaw) * flat };
}

/** How readily the camera gives up the house bearing for an open one. */
export const CAMERA_SWING = {
  /**
   * How much further than the lens itself the bearing is judged on.
   *
   * Not whether the camera fits — whether the *view* opens. A bearing with
   * a facade eight metres behind the lens passes a test of the lens alone
   * and still fills half a landscape frame with wall; probed to twice the
   * distance, the bearing that looks along the street wins instead.
   */
  probe: 2.4,
  /** The margin a different bearing has to win by. Hysteresis, in short. */
  gain: 0.3,
} as const;

/**
 * Which way round the camera should stand, out of doors.
 *
 * The flat is shot at one fixed bearing and must be: its walls are modelled
 * cut for that one angle. A street is not. Standing on the wrong side of it,
 * the house bearing puts a six-storey facade between the lens and the
 * raccoon — a frame of wall — and no amount of pulling the lens in fixes a
 * bearing that is pointed at a building.
 *
 * So out of doors the camera scores the four quarters of the district's own
 * grid on how far the view opens behind the lens, and keeps the one it has
 * unless another is clearly better. The hysteresis is the whole of the
 * design: walking down a pavement must not be a camera that swings at every
 * doorway.
 */
export function openCameraYaw(
  blockers: readonly CameraBlocker[],
  look: Point3,
  distance: number,
  pitchDegrees: number,
  candidates: readonly number[],
  current: number,
  swing: typeof CAMERA_SWING = CAMERA_SWING,
): number {
  if (candidates.length === 0) return current;
  const clearAt = (yaw: number, reach: number): number =>
    clearCameraFraction(blockers, look, yawOffset(reach, pitchDegrees, yaw));
  /*
   * Two questions, and the first one outranks the second: can the lens
   * stand there at all, and does the view open behind it? Weighted rather
   * than ranked, so a bearing that is merely a little tight never beats one
   * that is clear — a bearing scored on the long probe alone put the lens
   * inside a shop front and filled the frame with its back wall.
   */
  const score = (yaw: number): number =>
    clearAt(yaw, distance) * 2 + clearAt(yaw, distance * swing.probe);

  let best = current;
  let bestScore = score(current);
  if (bestScore >= 3) return current;
  for (const yaw of candidates) {
    const next = score(yaw);
    if (next > bestScore + swing.gain) {
      best = yaw;
      bestScore = next;
    }
  }
  return best;
}
