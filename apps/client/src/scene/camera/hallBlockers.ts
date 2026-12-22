/**
 * What the camera has to stay out of inside a great hall.
 *
 * In the mall and the station the lens follows behind him the way it does
 * on a street, so the walls need to hold it in: each outer wall is a box
 * standing outside its own inner face. What stands on the floor and is
 * taller than the lens and wide enough to fill the frame (a kiosk, the lift
 * shafts, a ticket office) is a box too. Columns and planters are not: the
 * lens passes a column in a step, and being pushed in and out by a row of
 * them would pump the picture.
 */

import type { InteriorDef } from '@roomate/content';
import type { CameraBlocker } from '@roomate/world';

/** Out from the wall's face: thicker than any one frame's step of the lens. */
const BEYOND = 12;
const OVER = 60;
/** The lens rides about this high: anything lower it looks over. */
const LENS_Y = 2;
/** Narrower than this, on its narrow side, the lens slides past it. */
const WIDE = 1;

export function hallBlockers(interior: InteriorDef): readonly CameraBlocker[] {
  const { width, depth } = interior;
  const walls: CameraBlocker[] = [
    { minX: -BEYOND, maxX: 0, minZ: -BEYOND, maxZ: depth + BEYOND, top: OVER },
    { minX: width, maxX: width + BEYOND, minZ: -BEYOND, maxZ: depth + BEYOND, top: OVER },
    { minX: -BEYOND, maxX: width + BEYOND, minZ: -BEYOND, maxZ: 0, top: OVER },
    { minX: -BEYOND, maxX: width + BEYOND, minZ: depth, maxZ: depth + BEYOND, top: OVER },
  ];
  const standing = interior.objects
    .filter(
      (o) =>
        o.solid && (o.elevation ?? 0) + o.height > LENS_Y && Math.min(o.width, o.depth) >= WIDE,
    )
    .map((o) => ({
      minX: o.x - o.width / 2,
      maxX: o.x + o.width / 2,
      minZ: o.z - o.depth / 2,
      maxZ: o.z + o.depth / 2,
      top: (o.elevation ?? 0) + o.height,
    }));
  return [...walls, ...standing];
}
