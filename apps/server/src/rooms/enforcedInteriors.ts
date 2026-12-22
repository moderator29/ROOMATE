/**
 * The shared places whose walls and furniture the server enforces.
 *
 * A place that is an interior has its data where the flat's is
 * (`interiorAt`), and the server can hold it to the same walls and the same
 * seat rule as a flat, from the same functions the client collides with.
 * But a wall the server has and the client does not freezes a raccoon on
 * everybody else's screen, so a place goes on this list one at a time, and
 * only when `enforcedInteriors.test.ts` passes for it: its interior exists,
 * every spot a body stands to use a thing is clear of the walls, and every
 * one of those spots can be walked to from every other through the
 * doorways, by a flood across the floor.
 *
 * Not on the list, and why:
 * - the landings of the block, the hotel floors and the airport: a lift, a
 *   cabin or a security line places or stops a body in ways only the client
 *   knows today (`docs/team/backend-contract.md`, section 4);
 * - every street: there is no shared data for a street's solids yet.
 */

import { GROCER, SOCIAL_VENUE } from '@roomate/content';

export const ENFORCED_INTERIORS: readonly string[] = [GROCER, SOCIAL_VENUE];

export function isEnforcedInterior(placeId: string): boolean {
  return ENFORCED_INTERIORS.includes(placeId);
}
