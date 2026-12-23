/**
 * A door leaf never passes through a body.
 *
 * The leaf used to swing on a clock and hit whatever stood there: a raccoon
 * beside a doorway ended up standing in the middle of the wood. Here the
 * angle a leaf wants is moved to the nearest one that is clear of everybody:
 * it stops against a body in its way and waits there, and one behind it
 * holds it further open.
 *
 * Headings follow the movers: 0 faces +z, and a turn about Y adds to them.
 */

import { AUTO_DOOR, MOVEMENT } from '@roomate/content';

export interface FloorSpot {
  readonly x: number;
  readonly z: number;
}

export interface Leaf {
  /** Where it is hinged, on the floor. */
  readonly x: number;
  readonly z: number;
  /** The way it runs from the hinge when it is shut, radians. */
  readonly heading: number;
  readonly length: number;
}

/** The furthest a leaf goes round, pushed back by somebody in front of it. */
const FURTHEST = Math.PI;

/** Round this far it lies back along the wall, and stays there. */
const FOLDED = Math.PI * 0.75;

function wrap(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** The angles, turning the way of `side`, at which a leaf would touch a body; null if it never can. */
function touching(leaf: Leaf, side: 1 | -1, body: FloorSpot): readonly [number, number] | null {
  const r = MOVEMENT.radius + AUTO_DOOR.thickness / 2;
  const dx = body.x - leaf.x;
  const dz = body.z - leaf.z;
  const d = Math.hypot(dx, dz);
  if (d >= leaf.length + r) return null;
  const at = wrap(Math.atan2(dx, dz) - leaf.heading) * side;
  /* His shoulder is on the hinge post: the leaf keeps to the far side of it from him. */
  if (d <= r) return [at - Math.PI / 2, at + Math.PI / 2];
  const along = Math.sqrt(d * d - r * r);
  const half =
    along <= leaf.length
      ? Math.asin(r / d)
      : Math.acos((leaf.length ** 2 + d * d - r * r) / (2 * leaf.length * d));
  return [at - half, at + half];
}

/** The angle nearest `want` (0 shut, growing open towards `side`) that is clear of every body. */
export function clearAngle(
  leaf: Leaf,
  side: 1 | -1,
  want: number,
  bodies: readonly FloorSpot[],
): number {
  const taken = bodies.flatMap((body) => {
    const range = touching(leaf, side, body);
    return range === null ? [] : [range];
  });
  if (taken.length === 0) return want;
  const clear = (angle: number): boolean =>
    angle >= 0 &&
    angle <= FURTHEST &&
    taken.every(([lo, hi]) => angle <= lo + 1e-6 || angle >= hi - 1e-6);
  /*
   * Folded back, it is behind whoever goes by along the wall: he presses it
   * flat. It does not fly round to the other side of him, across the way.
   */
  if (want > FOLDED && !clear(want)) return FURTHEST;
  let best: number | null = null;
  for (const angle of [want, 0, ...taken.flat()]) {
    if (clear(angle) && (best === null || Math.abs(angle - want) < Math.abs(best - want))) {
      best = angle;
    }
  }
  return best ?? want;
}

/**
 * The least open a door may be with somebody `distance` metres from its
 * middle, whatever its clock says: fully open before he can touch it. A slow
 * frame, a sprint or a sped-up evening can make him arrive early; the door
 * is tied to where he is, so it is never shut in front of a body passing it.
 */
export function openAtLeast(distance: number, reach: number, openBy: number): number {
  return Math.min(1, Math.max(0, (reach - distance) / (reach - openBy)));
}
