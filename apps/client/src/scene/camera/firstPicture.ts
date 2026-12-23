/**
 * What the first picture of a room holds, on its plan: from the spot a door
 * puts him down on, through the lens a phone held upright has. A room is
 * dressed by it, and its tests count by it.
 */

import { CAMERA, CAMERA_ORBIT, isHomeInterior } from '@roomate/content';
import type { Landing } from '@roomate/world';
import { indoorLens } from '../cameraFraming.ts';
import { firstTurn } from './arrival.ts';

const UPRIGHT = 390 / 844;
const DEG = Math.PI / 180;

export interface FirstPicture {
  readonly eye: { readonly x: number; readonly y: number; readonly z: number };
  /** Metres in front of the lens he stands. */
  readonly him: number;
  /** Where a spot of the floor is: metres ahead of the lens, and how far off the middle, -1 to 1 at the picture's edges. */
  readonly at: (x: number, z: number) => { readonly ahead: number; readonly across: number };
  /** Whether somebody on this spot is in the picture, whole. */
  readonly shows: (x: number, z: number) => boolean;
}

export function firstPicture(interiorId: string, landing: Landing): FirstPicture {
  const home = isHomeInterior(interiorId);
  const lens = indoorLens(UPRIGHT, undefined, home);
  const turn = firstTurn(home, landing.facing / DEG, CAMERA.yaw, CAMERA_ORBIT.indoorRange);
  const way = (CAMERA.yaw + turn) * DEG;
  const flat = lens.roomArm * Math.cos(lens.pitch * DEG);
  const eye = {
    x: landing.x + Math.sin(way) * flat + Math.cos(way) * lens.sideShift,
    y: lens.aimHeight + lens.roomArm * Math.sin(lens.pitch * DEG),
    z: landing.z + Math.cos(way) * flat - Math.sin(way) * lens.sideShift,
  };
  const half = Math.tan((lens.fov / 2) * DEG) * UPRIGHT;
  const at = (x: number, z: number): { ahead: number; across: number } => {
    const [dx, dz] = [x - eye.x, z - eye.z];
    const ahead = -(dx * Math.sin(way) + dz * Math.cos(way));
    const across = dx * Math.cos(way) - dz * Math.sin(way);
    return { ahead, across: ahead <= 0 ? Infinity : across / (ahead * half) };
  };
  return {
    eye,
    him: flat,
    at,
    shows: (x, z) => {
      const { ahead, across } = at(x, z);
      return ahead > 2 && Math.abs(across) < 0.95;
    },
  };
}
