/**
 * How high somebody in the crowd is drawn. The crowd itself walks on the
 * flat; only the drawing knows about kerbs.
 */

import type { CrowdPerson } from '@roomate/sim';

/** How quickly somebody is up a kerb, or down it. */
const KERB_EASE_PER_S = 12;

/** The ground under them this frame: at once where they are first seen, eased over a kerb after. */
export function easedGround(was: number | undefined, top: number, delta: number): number {
  return was === undefined ? top : was + (top - was) * (1 - Math.exp(-KERB_EASE_PER_S * delta));
}

/**
 * Where the soles go, or for somebody sitting the model's own zero, its hips
 * `hipsM` above that. A seat's height is given from the floor of the place,
 * whatever the feet are on.
 */
export function bodyY(
  person: Pick<CrowdPerson, 'seatY' | 'floorY'>,
  ground: number,
  hipsM: number,
): number {
  if (person.seatY === null) return ground;
  return Math.max(ground, (person.floorY ?? 0) + person.seatY - hipsM);
}
