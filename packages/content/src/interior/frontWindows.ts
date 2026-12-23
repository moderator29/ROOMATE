/** Windows either side of a street door, looking out on the street the room is on. */

import type { InteriorObjectDef } from '../apartment/types.js';

/**
 * In the wall he came in by (`z` its line, the south one) or in the east one
 * (`x` its line). A real opening with the street behind it: that wall is as
 * much a wall of the room as the one he faces.
 */
export function frontWindows(
  prefix: string,
  room: string,
  wall: { readonly z: number } | { readonly x: number },
  middles: readonly number[],
  size: { readonly width: number; readonly height: number; readonly sill: number } = {
    width: 2.2,
    height: 1.4,
    sill: 0.95,
  },
): readonly InteriorObjectDef[] {
  const south = 'z' in wall;
  return middles.map((middle) => ({
    id: `${prefix}-front-window-${south ? 's' : 'e'}-${String(middle)}`,
    kind: 'window',
    room,
    x: south ? middle : wall.x - 0.1,
    z: south ? wall.z - 0.1 : middle,
    width: size.width,
    depth: 0.1,
    height: size.height,
    elevation: size.sill,
    rotation: south ? 180 : 270,
    solid: false,
  }));
}
