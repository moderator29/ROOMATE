/**
 * Keeping the lens out of the walls, outdoors.
 *
 * Indoors the flat solves this with arithmetic: its walls are a known
 * height, so a camera that is high enough is clear of all of them. A street
 * is not like that. The blocks are six storeys, they stand on both sides,
 * and the camera sits behind the raccoon at a fixed bearing — so walking to
 * the wrong end of a pavement put the lens inside a facade and the frame
 * became a dark wall with a tree in it. That is what
 * `docs/screens/street/night-market-stalls-844x390.jpg` is a picture of, and
 * it is `CLAUDE.md` §13: the camera never clips through walls.
 *
 * The fix is the oldest one there is: walk out from the player towards where
 * the camera wants to be, and stop at the last point you can still see them
 * from. Pure, cheap — a handful of box tests against the buildings near the
 * player — and no three.js, so it is a unit test rather than a screenshot.
 */

import { roofPitchOf } from './kit.js';
import type { DistrictLayout } from './types.js';

/** A building, as the camera sees it: a footprint with a height on it. */
export interface CameraBlocker {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** Metres above the ground. Above this the camera is over the roof. */
  readonly top: number;
  /** Where it starts, for what hangs out over the pavement: a canopy is a roof to walk under. Left out, the ground. */
  readonly base?: number;
}

/**
 * Every building in the district, as a box the camera must stay out of.
 *
 * **Roof included.** The top used to be the top floor, so a lens that
 * cleared the walls could still sit inside the pitch above them — and a
 * roof seen from the inside is an untextured slab across a quarter of the
 * frame, which is what the founder photographed. The eaves overhang by
 * 45 cm in the kit, so the footprint grows by half that on each side.
 */
export function cameraBlockersOf(layout: DistrictLayout): readonly CameraBlocker[] {
  const eaves = 0.23;
  return layout.buildings.map((building) => ({
    minX: building.x - building.width / 2 - eaves,
    maxX: building.x + building.width / 2 + eaves,
    minZ: building.z - building.depth / 2 - eaves,
    maxZ: building.z + building.depth / 2 + eaves,
    top: building.floors * building.floorHeight + roofPitchOf(building),
  }));
}

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

function inside(blocker: CameraBlocker, point: Point3, margin: number, headroom: number): boolean {
  return (
    point.y < blocker.top + headroom &&
    point.x > blocker.minX - margin &&
    point.x < blocker.maxX + margin &&
    point.z > blocker.minZ - margin &&
    point.z < blocker.maxZ + margin
  );
}

/**
 * How much air there is between him and a building, metres; under nought by as
 * much as he is inside its eaves. The lens is asked for no more than that:
 * somebody at a shop front stood nearer to it than the margin, so every way
 * out was shut from its first step, and the lens came down onto his head.
 */
function airAt(blocker: CameraBlocker, { x, z }: Point3): number {
  return Math.max(blocker.minX - x, x - blocker.maxX, blocker.minZ - z, z - blocker.maxZ);
}

/** How far from a footprint a camera has to stay, and how finely to look. */
export const CAMERA_CLEARANCE = {
  /** Metres of air between the lens and a wall. */
  margin: 0.6,
  /**
   * Metres of air between the lens and the front he stands at: past the
   * hanging signs over his head and the awnings beside them, which reach
   * 1.35 m out from the wall. One distance for every front, so the lens is
   * still while he walks along a row of awnings and bare walls.
   */
  signs: 2,
  /**
   * Metres of air the lens needs **above** a roof before flying over it
   * counts as clear.
   *
   * Clearing a wall is not the same as clearing a building. The test used
   * to be the same 0.6 m in every direction, so a lens a metre above a
   * single-storey shop was "outside" it — and a roof a metre under the
   * lens is not a roof any more, it is a brown rectangle across a quarter
   * of the frame. That is the slab in the corners of
   * `docs/screens/street/day-corner-shop-844x390.jpg`, and it is the same
   * complaint as the facade: the camera is in the architecture.
   *
   * A street camera belongs over the street. Three and a half metres is
   * taller than the gap between a shop's roof and the lens at the close
   * stops, so over a low building the march pulls the lens back in towards
   * the raccoon until it is over the road again — and it is far smaller
   * than the clearance the neighbourhood and city stops have over a
   * six-storey block, which are meant to look down on roofs and still do.
   */
  roofHeadroom: 3.5,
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

  /* One for the whole front: the shop next door stands in the same line. */
  const air = Math.min(...near.map((one) => airAt(one, look))) - 1e-6;
  const margin = Math.min(clearance.margin, air);

  let clear = 1;
  for (let step = 1; step <= clearance.samples; step += 1) {
    const t = step / clearance.samples;
    const at: Point3 = {
      x: look.x + offset.x * t,
      y: look.y + offset.y * t,
      z: look.z + offset.z * t,
    };
    if (near.some((blocker) => inside(blocker, at, margin, clearance.roofHeadroom))) {
      clear = (step - 1) / clearance.samples;
      break;
    }
  }
  return Math.max(clearance.leastFraction, clear);
}

/**
 * The way back from somebody standing at a shop front, swung out from the
 * wall: he may be nose to the glass, and the lens still looks past the signs
 * that hang over the pavement and not into the back of one. Nothing for
 * anybody further from the wall than the lens has to be.
 */
export function outFromWall(
  blockers: readonly CameraBlocker[],
  look: Point3,
  offset: Point3,
  signs: number = CAMERA_CLEARANCE.signs,
): Point3 {
  let front: CameraBlocker | undefined;
  let air = signs;
  for (const blocker of blockers) {
    if (look.y >= blocker.top) continue;
    const here = airAt(blocker, look);
    if (here < air) [front, air] = [blocker, here];
  }
  if (front === undefined) return offset;
  const { x, z } = look;
  /* The side of it he is on: the wall runs on that way past the last shop. */
  if (air === front.minX - x) return { ...offset, x: Math.min(offset.x, air - signs) };
  if (air === x - front.maxX) return { ...offset, x: Math.max(offset.x, signs - air) };
  if (air === front.minZ - z) return { ...offset, z: Math.min(offset.z, air - signs) };
  return { ...offset, z: Math.max(offset.z, signs - air) };
}

const DEG = Math.PI / 180;

/**
 * How far a level look goes before it meets a building, in metres, up to
 * `reach`: whether a view is a view, or a wall. `heading` is the way it
 * looks, in degrees, 0 towards +Z.
 */
export function openView(
  blockers: readonly CameraBlocker[],
  from: Point3,
  heading: number,
  reach: number,
): number {
  const dx = Math.sin(heading * DEG);
  const dz = Math.cos(heading * DEG);
  let open = reach;
  for (const box of blockers) {
    if (from.y >= box.top) continue;
    let near = 0;
    let far = open;
    for (const [at, way, low, high] of [
      [from.x, dx, box.minX, box.maxX],
      [from.z, dz, box.minZ, box.maxZ],
    ] as const) {
      if (Math.abs(way) < 1e-9) {
        if (at < low || at > high) far = -1;
        continue;
      }
      const a = (low - at) / way;
      const b = (high - at) / way;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    if (near <= far) open = near;
  }
  return open;
}
