/**
 * Who else is sitting down, for the furniture fade (`foregroundFade.ts`).
 *
 * A chair close under the lens is taken away so it is no blur across the
 * frame. With a customer sat in it that left him sitting on air at the car
 * dealer's desk: a seat somebody is on stays under him.
 */

import type { Standing } from './foregroundFade.ts';

/** Somebody who may be sat down: his own motion, read as it is this frame. */
export interface Sitter {
  readonly current: {
    readonly x: number;
    readonly z: number;
    /** The seat he is on, or nothing while he is on his feet. */
    readonly rest?: object | null | undefined;
  };
}

/** How far outside a seat's edge its sitter may be, in metres: he perches at the front of a deep one. */
const EDGE = 0.15;

const sitters = new Set<Sitter>();

/** Say that this person may sit on the furniture. Returns its undo. */
export function watchSitter(sitter: Sitter): () => void {
  sitters.add(sitter);
  return () => {
    sitters.delete(sitter);
  };
}

/** Whether somebody is sat on this piece just now. */
export function satOn(thing: Standing): boolean {
  if (sitters.size === 0) return false;
  const cos = Math.cos(thing.turn);
  const sin = Math.sin(thing.turn);
  for (const { current } of sitters) {
    if (current.rest === undefined || current.rest === null) continue;
    const dx = current.x - thing.x;
    const dz = current.z - thing.z;
    if (Math.abs(dx * cos - dz * sin) > thing.halfWidth + EDGE) continue;
    if (Math.abs(dx * sin + dz * cos) <= thing.halfDepth + EDGE) return true;
  }
  return false;
}
