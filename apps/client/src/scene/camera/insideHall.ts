/**
 * The lens stays inside a hall that draws its own walls.
 *
 * On the interior kit a wall between him and the lens fades, so the lens may
 * stand outside the room (`indoorArm.ts`). The club and the terminal are
 * drawn by scenes of their own, whose walls do not: from just inside their
 * doors the picture was the black back of a wall, with him nowhere in it.
 *
 * So there the lens slides along the wall instead of going through it, and
 * climbs by what it lost, so he does not fill the glass. In a corner, where
 * it would hang straight over him, it looks past him into the hall.
 */

import { CAMERA_HALL } from '@roomate/content';

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The hall's floor, from a corner at nought, in metres. */
export interface HallFloor {
  readonly width: number;
  readonly depth: number;
}

export interface HeldLens {
  readonly lens: Spot;
  /** What it looks at: him, or a little past him where it stands over his head. */
  readonly look: Spot;
}

/** As near a wall as the lens may stand, or as near as he stands himself. */
function along(wanted: number, his: number, size: number): number {
  const { wallMetres, leastMetres } = CAMERA_HALL;
  const low = Math.min(wallMetres, Math.max(leastMetres, his));
  const high = Math.max(size - wallMetres, Math.min(size - leastMetres, his));
  return Math.min(high, Math.max(low, wanted));
}

export function insideHall(lens: Spot, look: Spot, hall: HallFloor): HeldLens {
  const x = along(lens.x, look.x, hall.width);
  const z = along(lens.z, look.z, hall.depth);
  if (x === lens.x && z === lens.z) return { lens, look };
  const rise = lens.y - look.y;
  const reach = Math.hypot(lens.x - look.x, rise, lens.z - look.z);
  const flat = Math.hypot(x - look.x, z - look.z);
  const climbed = look.y + Math.sqrt(Math.max(rise * rise, reach * reach - flat * flat));
  const held = { x, y: Math.max(lens.y, Math.min(CAMERA_HALL.topMetres, climbed)), z };
  const past = Math.max(0, CAMERA_HALL.overheadMetres - flat);
  const wantedFlat = Math.hypot(lens.x - look.x, lens.z - look.z);
  if (past === 0 || wantedFlat === 0) return { lens: held, look };
  return {
    lens: held,
    look: {
      x: look.x - ((lens.x - look.x) / wantedFlat) * past,
      y: look.y,
      z: look.z - ((lens.z - look.z) / wantedFlat) * past,
    },
  };
}
