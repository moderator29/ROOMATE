/**
 * Where the cars on the road are looked at from, for how much of each is
 * drawn: held until the lens has really gone somewhere. A lens that only
 * sways behind him would send a cab standing on the line from its full body
 * to its simple one and back.
 */

export interface Viewer {
  x: number;
  z: number;
}

/** The lens may go this far before it counts, metres. */
export const HELD_WITHIN_M = 1.5;

export function holdViewer(held: Viewer, lens: Readonly<Viewer>): Viewer {
  if (!(Math.hypot(lens.x - held.x, lens.z - held.z) < HELD_WITHIN_M)) {
    held.x = lens.x;
    held.z = lens.z;
  }
  return held;
}
