/**
 * What a place on the map is for, read off the world graph.
 *
 * `MapPlace` carries a tint and a line, not a venue, so the purpose is
 * looked up from the graph node the place came from —
 * `docs/contracts/MAP-READ-CONTRACT.md` stays exactly as it is. Content owns
 * the table; this is the one line of wiring between the graph and it.
 */

import {
  discoveryReward,
  purposeFor,
  purposeOfPlace,
  type PlacePurposeDef,
  type PlacePurposeId,
} from '@roomate/content';
import { nodeOf } from './travelWorld.ts';

/** The place's purpose, by id. `area` when the world has never heard of it. */
export function purposeOfId(id: string): PlacePurposeId {
  const node = nodeOf(id);
  if (node === null) return 'area';
  return purposeOfPlace({ id, kind: node.kind, venueKind: node.venue?.kind });
}

export function purposeDefOf(id: string): PlacePurposeDef {
  const node = nodeOf(id);
  if (node === null) return purposeFor({ id });
  return purposeFor({ id, kind: node.kind, venueKind: node.venue?.kind });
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
