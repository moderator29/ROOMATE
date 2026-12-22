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
 * doorways, by a flood across the floor; and a bot has walked that tour
 * through a real room without once being pulled back.
 *
 * Not on the list, and why:
 * - any place with a lift in it (the landings of Number 14, the hotel's
 *   lobby, ninth floor and roof, Tern House, the plaza): the car carries a
 *   body in ways only the client knows until rides are data
 *   (`docs/team/backend-contract.md`, section 5);
 * - the airport: its security line is a solid the scene adds;
 * - the two showrooms: nothing in them to stand at, so the check proves
 *   nothing yet;
 * - every street: there is no shared data for a street's solids yet.
 */

import {
  DEEP_END_PLACE,
  FORKYARD_PLACE,
  GROCER,
  HOSPITAL,
  KEYHOLE_PLACE,
  LANDLORD_HOME_PLACE,
  MARKET_BUILDING,
  NUMBER_4_UPPER,
  OVERNIGHT_ROOM_904,
  SOCIAL_VENUE,
} from '@roomate/content';

export const ENFORCED_INTERIORS: readonly string[] = [
  GROCER,
  SOCIAL_VENUE,
  // Added 22 December, each after the same walk: reached by a street door,
  // a door or a stair, with no lift and nothing that carries a body.
  MARKET_BUILDING,
  DEEP_END_PLACE,
  HOSPITAL,
  OVERNIGHT_ROOM_904,
  KEYHOLE_PLACE,
  LANDLORD_HOME_PLACE,
  FORKYARD_PLACE,
  NUMBER_4_UPPER,
];

export function isEnforcedInterior(placeId: string): boolean {
  return ENFORCED_INTERIORS.includes(placeId);
}
