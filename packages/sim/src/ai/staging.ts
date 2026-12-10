/**
 * Standing a moment up so the fixed camera can read it.
 *
 * Two shapes, both from the experience references, both arithmetic:
 *
 * **One performer, a ring of watchers.** A group activity with everybody
 * performing at once reads as a screensaver. It needs a focal role and a
 * watcher role, and the watchers need to be *facing* the performer and
 * *reacting*. `watcherRing` picks the spots and the facings.
 *
 * **A pair, turned in, both faces to the lens.** `pairAnchors` picks the two
 * spots, the two facings and the head turn that pays for them.
 *
 * The one fixed input is `CAMERA.yaw`, which is 45 degrees and does not
 * change. `packages/content/src/staging.ts` carries the full statement of
 * what that costs and why the pair is toed in rather than face to face; the
 * short version is that two raccoons looking straight at each other have
 * facings 180 degrees apart, and the camera can only ever see one of those
 * two faces. Every number here is tuning from that file.
 *
 * Conventions, matching `MoverState` and `faceTowards` in the crowd: a
 * facing is radians, 0 towards +Z, forward is `(sin f, cos f)`. Distances
 * are metres in whatever local frame the caller is working in.
 *
 * Pure: no clock, no randomness, no state. This is geometry, and it is the
 * geometry a scene beat would ask for — `docs/SCENE-PRIMITIVE.md` owns the
 * order of beats and this owns where the bodies go. There is deliberately no
 * second idea of a scene in here.
 */

import { CAMERA, PAIR_STAGING, WATCHER_RING } from '@roomate/content';

const RADIANS_PER_DEGREE = Math.PI / 180;

/** The bearing from anything in the world towards the camera. Fixed. */
export const TOWARDS_CAMERA = CAMERA.yaw * RADIANS_PER_DEGREE;

/** A place to stand, the way the mover and the crowd both express one. */
export interface StandSpot {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 towards +Z. */
  readonly facing: number;
}

/**
 * True when a raccoon at this facing has its face towards the camera.
 *
 * `dot(forward, towardsCamera) > 0`, written out. The test the whole file
 * exists to satisfy, and the one a reviewer should reach for.
 */
export function facesCamera(facing: number): boolean {
  return Math.cos(facing - TOWARDS_CAMERA) > 0;
}

/** The bearing from one point to another, or the fallback when they coincide. */
export function bearingTo(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  fallback: number,
): number {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  return Math.hypot(dx, dz) < 0.05 ? fallback : Math.atan2(dx, dz);
}

/** Somebody who could be pulled into a ring: an agent, a citizen, a player. */
export interface Bystander {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

export interface Watcher {
  readonly id: string;
  /** Where they should stand to watch, and which way to look. */
  readonly spot: StandSpot;
  /** How far they have to walk to take it, in metres. */
  readonly walkMetres: number;
}

/**
 * Who watches the performer, and from where.
 *
 * Nearest first, because the nearest is the one a player believes turned
 * round; capped at `WATCHER_RING.maxWatchers`, because past five a crowd
 * stops reading as individuals. Anybody further than `joinMetres` is left
 * alone: too far to look up is too far to walk over.
 *
 * The spots are spread across an arc centred on the direction *away* from
 * the camera, so a watcher stands behind or beside the performer and looks
 * back towards the lens as they look at them. That is why the ring reads:
 * every watcher's face is in frame, which `facesCamera` asserts in the test.
 */
export function watcherRing(
  performer: { readonly x: number; readonly z: number },
  bystanders: readonly Bystander[],
  options: { readonly radiusMetres?: number } = {},
): readonly Watcher[] {
  const radius = Math.max(
    WATCHER_RING.minRadiusMetres,
    options.radiusMetres ?? WATCHER_RING.radiusMetres,
  );
  const near = bystanders
    .map((one) => ({ one, distance: Math.hypot(one.x - performer.x, one.z - performer.z) }))
    .filter((entry) => entry.distance <= WATCHER_RING.joinMetres)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, WATCHER_RING.maxWatchers);

  const arc = WATCHER_RING.arcDegrees * RADIANS_PER_DEGREE;
  const away = TOWARDS_CAMERA + Math.PI;

  return near.map((entry, at) => {
    // One watcher stands dead centre of the arc; two sit at its ends; more
    // space out evenly between them. `near.length - 1` is never divided by
    // zero because the single-watcher case takes the 0.5 branch.
    const across = near.length === 1 ? 0.5 : at / (near.length - 1);
    const bearing = away - arc / 2 + arc * across;
    const x = performer.x + Math.sin(bearing) * radius;
    const z = performer.z + Math.cos(bearing) * radius;
    return {
      id: entry.one.id,
      spot: { x, z, facing: bearingTo(x, z, performer.x, performer.z, TOWARDS_CAMERA) },
      walkMetres: Math.hypot(x - entry.one.x, z - entry.one.z),
    };
  });
}

export interface PairSpot extends StandSpot {
  /**
   * Radians the neck and head turn back towards the partner, off whatever
   * clip is playing. Signed the same way as `facing`. The body is three
   * quarters to the camera; this is what still makes it a conversation.
   */
  readonly headTurn: number;
}

/**
 * The two places a pair stands to be photographed as a pair.
 *
 * Square across the camera's view direction, then both toed in towards the
 * lens by `PAIR_STAGING.insetDegrees`. Both faces are then in frame — which
 * is impossible if they look straight at each other — and `headTurn` is the
 * neck rotation that aims the gaze back at the partner.
 *
 * `anchor` is the middle of the pair: the spot the conversation is happening
 * at, not where either raccoon stands.
 */
export function pairAnchors(anchor: {
  readonly x: number;
  readonly z: number;
}): readonly [PairSpot, PairSpot] {
  const half = PAIR_STAGING.apartMetres / 2;
  const inset = PAIR_STAGING.insetDegrees * RADIANS_PER_DEGREE;
  const headTurn = PAIR_STAGING.headTurnDegrees * RADIANS_PER_DEGREE;
  // The screen-horizontal axis: a quarter turn off the direction to the
  // camera, so a step along it moves sideways across the frame and not
  // towards or away from the lens.
  const across = TOWARDS_CAMERA - Math.PI / 2;

  const left = {
    x: anchor.x + Math.sin(across) * half,
    z: anchor.z + Math.cos(across) * half,
  };
  const right = {
    x: anchor.x - Math.sin(across) * half,
    z: anchor.z - Math.cos(across) * half,
  };

  // `left` sits a half-step along `across`, so it looks at its partner along
  // `across + PI`, and `right` looks back along `across`. Both of those are
  // exactly square to the lens. Turning each towards the camera is then one
  // step down for `left` and one step up for `right`, and the head turns the
  // other way by the same amount so the gaze lands back on the partner the
  // body no longer points at.
  return [
    { ...left, facing: across + Math.PI - inset, headTurn },
    { ...right, facing: across + inset, headTurn: -headTurn },
  ];
}
