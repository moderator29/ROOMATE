/**
 * What stays in his paws after he has picked it up, and when it goes.
 *
 * A pick-up used to end with the thing gone: he took the bin bag and walked
 * off with nothing. He keeps it now until he is where it belongs (the bag at
 * the front door, a mug at the sink), or starts something that needs his
 * paws, whichever comes first. The rows are content (`TAKEN_ALONG`).
 *
 * Pure, and for drawing only: what the chore is worth was settled when the
 * pick-up finished, so nobody loses a chore by putting the bag down early.
 */

import { INTERACT, TAKEN_ALONG, type InteriorObjectDef, type TakenAlong } from '@roomate/content';
import { distanceToObject } from './interact.js';

/** What an interaction leaves in his paws as it finishes; null for most. */
export function takenAlong(interactionId: string): TakenAlong | null {
  return TAKEN_ALONG[interactionId] ?? null;
}

/** What is still in them where he is now: null once it is where it belongs. */
export function stillInHand(
  inHand: TakenAlong,
  he: { readonly x: number; readonly z: number },
  objects: readonly InteriorObjectDef[],
): TakenAlong | null {
  const there = objects.some(
    (object) =>
      object.kind === inHand.downAt && distanceToObject(he, object) <= INTERACT.reachMetres,
  );
  return there ? null : inHand;
}
