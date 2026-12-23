/**
 * What can be seen from where he stands in a home, on the plan.
 *
 * The doors of a home shut themselves (`autoDoor.ts`), so a wall with a door
 * in it hides what is behind it as a wall without one does; a low wall, and a
 * way that never had a door, hide nothing. Whatever he can see as his own
 * door opens has to be there; the rest may come a moment after.
 */

import type { InteriorDef } from '../apartment/types.js';

type Walls = Pick<InteriorDef, 'walls'>;

export interface PlanSpot {
  readonly x: number;
  readonly z: number;
}

/** A thing on the plan: its middle, its size before it is turned, and its turn in degrees. */
export interface PlanPiece extends PlanSpot {
  readonly width: number;
  readonly depth: number;
  readonly rotation: number;
}

/** Whether nothing that hides stands on the straight line between two spots. */
export function clearSight({ walls }: Walls, a: PlanSpot, b: PlanSpot): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  return !walls.some(({ kind, from, to, openings = [] }) => {
    if (kind === 'low') return false;
    const [wx, wz] = [to[0] - from[0], to[1] - from[1]];
    const across = dx * wz - dz * wx;
    /* Along the wall, not through it. */
    if (Math.abs(across) < 1e-9) return false;
    const [ox, oz] = [from[0] - a.x, from[1] - a.z];
    const onSight = (ox * wz - oz * wx) / across;
    const onWall = (ox * dz - oz * dx) / across;
    if (onSight <= 0 || onSight >= 1 || onWall < 0 || onWall > 1) return false;
    const at = onWall * Math.hypot(wx, wz);
    return !openings.some((one) => one.doorless === true && Math.abs(one.at - at) < one.width / 2);
  });
}

/** The lens is never further from him than this indoors, so it sees no further round a corner. */
const LENS_AWAY_M = 2.5;
/** How far off a piece is still waited for at the door, in metres. */
const COMES_WITH_HIM_M = 7.5;
const ROUND = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

/** The corners and the middle of a piece, drawn in a hair so that one against a wall is on its own side of it. */
function spotsOf({ x, z, width, depth, rotation }: PlanPiece): PlanSpot[] {
  const turn = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const corners = [-0.45, 0.45].flatMap((w) => [-0.45, 0.45].map((d) => [w * width, d * depth]));
  return [{ x, z }].concat(
    corners.map(([w = 0, d = 0]) => ({ x: x + w * cos + d * sin, z: z - w * sin + d * cos })),
  );
}

/** Whether some of a piece can be seen from a spot. */
export function seesPiece(home: Walls, from: PlanSpot, piece: PlanPiece): boolean {
  return spotsOf(piece).some((spot) => clearSight(home, from, spot));
}

/**
 * Whether any of a piece can be seen with him standing at `him`, wherever
 * round him the lens is by then. Not one further off than `COMES_WITH_HIM_M`:
 * on a phone it is a few pixels, and it can come before he gets near.
 */
export function seenFrom(home: Walls, him: PlanSpot, piece: PlanPiece): boolean {
  if (Math.hypot(piece.x - him.x, piece.z - him.z) > COMES_WITH_HIM_M) return false;
  const eyes = ROUND.map((turn) => ({
    x: him.x + Math.sin(turn) * LENS_AWAY_M,
    z: him.z + Math.cos(turn) * LENS_AWAY_M,
  })).filter((eye) => clearSight(home, him, eye));
  return [him, ...eyes].some((eye) => seesPiece(home, eye, piece));
}
