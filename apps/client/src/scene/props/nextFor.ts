/**
 * Which of what is still to come he will get to first: the nearest, with what
 * lies the way he is heading counted as nearer than what lies behind him.
 */

import type { InteriorObjectDef } from '@roomate/content';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Straight ahead a metre counts as this much less, and straight behind as this much more. */
const AHEAD = 0.4;

/** `facing` in radians, 0 towards +z. The list is left as it was. */
export function nextFor<T extends { readonly object: Pick<InteriorObjectDef, 'x' | 'z'> }>(
  pieces: readonly T[],
  him: Spot,
  facing: number,
): T[] {
  const [ax, az] = [Math.sin(facing), Math.cos(facing)];
  const far = ({ object }: T): number => {
    const [dx, dz] = [object.x - him.x, object.z - him.z];
    return Math.hypot(dx, dz) - AHEAD * (dx * ax + dz * az);
  };
  return [...pieces].sort((a, b) => far(a) - far(b));
}
