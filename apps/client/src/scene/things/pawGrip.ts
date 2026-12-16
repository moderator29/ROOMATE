/**
 * Where a thing held in one paw sits in the hand's own frame (`PAW_GRIP`).
 *
 * The thing is built standing on its base with its length up its own y
 * (`thingParts`). Held, that length runs along the hand's x, the line of the
 * knuckles, with the top past the thumb, held below its middle, in front of
 * the palm (the hand's z) and part way along the fingers (the hand's y).
 */

import { PAW_GRIP } from '@roomate/content';
import { lookOf } from './thingParts.ts';

export interface HeldPlacement {
  /** Where the thing's base goes, metres in the hand's frame. */
  readonly base: readonly [number, number, number];
  /** Its turn about the hand's z, radians: its up onto the hand's x. */
  readonly roll: number;
  /** Its length, metres, base to top along the hand's x. */
  readonly length: number;
}

/** How this item sits in a paw, or null when it hangs as it is built. */
export function heldPlacement(itemId: string): HeldPlacement | null {
  const { shape, size } = lookOf(itemId);
  const grip = PAW_GRIP[shape];
  if (grip === undefined) return null;
  const length = size[1];
  return { base: [-length * grip.below, grip.fingers, grip.palm], roll: -Math.PI / 2, length };
}
