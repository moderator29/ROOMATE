/**
 * What a place is for, read off the world graph, for the first-visit reward.
 *
 * The purpose itself is declared in the destination registry
 * (`content/destinations.ts`) and read through `purposeOfPlace`; this is
 * the one line of wiring between a graph node and it.
 */

import { discoveryReward, purposeOfPlace, type PlacePurposeId } from '@roomate/content';
import { nodeOf } from './travelWorld.ts';

/** The place's purpose, by id. `area` when the world has never heard of it. */
export function purposeOfId(id: string): PlacePurposeId {
  const node = nodeOf(id);
  if (node === null) return 'area';
  return purposeOfPlace({ id, kind: node.kind, venueKind: node.venue?.kind });
}

/**
 * What finding this place for the first time pays, in minor units.
 *
 * Nought is a real answer and means no reward is granted and none is
 * announced. A place the world does not hold pays nothing at all.
 */
export function discoveryRewardOf(id: string): number {
  if (nodeOf(id) === null) return 0;
  return discoveryReward(purposeOfId(id));
}
