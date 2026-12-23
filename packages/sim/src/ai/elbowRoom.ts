/**
 * Room for a body, not only for a claim.
 *
 * A reservation is on an object, and two objects can be used from the same
 * patch of floor: a desk and its chair, the counter and the fridge beside
 * it, the table and the mirror over it. Each was claimed by a different
 * raccoon, both claims were good, and the two of them stood inside each
 * other for as long as the longer job took. So before a roommate wants an
 * object he asks where his body would be, and whether somebody's is there.
 */

import { AI, type InteriorDef, type InteriorObjectDef } from '@roomate/content';
import { interactSpot } from '../interact/interact.js';
import { restAnchorsFor, restFrameFor, type RestFrame } from '../interact/rest.js';
import { poseOf, type Seating } from '../interact/seating.js';
import type { Reservations } from './reservations.js';
import type { Agent } from './types.js';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where a body claiming this object is: on its seat or its mattress, or stood at its spot. */
function bodyOn(object: InteriorObjectDef, seat: number): Spot {
  const frame = restFrameFor(object, 'sit', seat) ?? restFrameFor(object, 'lie', seat);
  return frame === undefined ? interactSpot(object) : frame.origin;
}

/** The object and seat a reservation's slot names. */
function claimOf(slot: string): { readonly objectId: string; readonly seat: number } {
  const hash = slot.indexOf('#');
  if (hash < 0) return { objectId: slot, seat: 0 };
  return { objectId: slot.slice(0, hash), seat: Number.parseInt(slot.slice(hash + 1), 10) || 0 };
}

/** Whether a thing is somewhere to be: a seat or a bed, not a table he works at. */
const isSeat = (object: InteriorObjectDef): boolean =>
  restAnchorsFor(object, 'sit').length + restAnchorsFor(object, 'lie').length > 0;

/** Where he would be, doing this the way `seating` has it. */
function bodyFor(apartment: InteriorDef, object: InteriorObjectDef, seating: Seating): Spot {
  const { anim, on } = seating;
  const seat = on === null ? undefined : apartment.objects.find(({ id }) => id === on.objectId);
  const frame = seat && on ? restFrameFor(seat, anim, on.seat) : undefined;
  return frame?.origin ?? interactSpot(object);
}

/** False when using `object` would stand or sit this raccoon inside somebody on another object. */
export function hasElbowRoom(
  apartment: InteriorDef,
  reservations: Reservations,
  claimantId: string,
  object: InteriorObjectDef,
  seating: Seating,
): boolean {
  const mine = bodyFor(apartment, object, seating);
  const claims = Object.entries(reservations).flatMap(([slot, holder]) => {
    const { objectId, seat } = claimOf(slot);
    const thing = apartment.objects.find((o) => o.id === objectId);
    return thing === undefined || holder === claimantId ? [] : [{ holder, thing, seat }];
  });
  for (const { holder, thing, seat } of claims) {
    if (thing.id === object.id || thing.id === seating.on?.objectId) continue;
    /* The table he works at is his too, but he is in the chair. */
    const inSeat = claims.some((other) => other.holder === holder && isSeat(other.thing));
    if (inSeat && !isSeat(thing)) continue;
    const theirs = bodyOn(thing, seat);
    if (Math.hypot(mine.x - theirs.x, mine.z - theirs.z) < AI.elbowRoomM) return false;
  }
  return true;
}

/** A body in the flat: a roommate, or the player. */
interface Body extends Spot {
  readonly id: string;
}

/** Where a roommate's body is this moment: on what he is using, or on his feet. */
export function bodyOfAgent(agent: Agent, apartment: InteriorDef): Body {
  const frame = agent.activity === 'using' ? poseOf(apartment, agent)?.frame : null;
  const at = frame?.origin ?? agent.mover;
  return { id: agent.id, x: at.x, z: at.z };
}

/**
 * The last look as he gets there. A thing with no spot of its own (a run of
 * counter) is used from wherever he could reach it, which nobody knows until
 * he has: if somebody is already in that place, he does something else.
 * `who` is anybody with a body: a roommate, or a player on the server.
 */
export function placeIsFree(
  who: Pick<Agent, 'mover'> & { readonly id: string },
  frame: RestFrame | null,
  bodies: readonly Body[],
): boolean {
  const mine = frame?.origin ?? who.mover;
  return bodies.every(
    (body) =>
      body.id === who.id || Math.hypot(body.x - mine.x, body.z - mine.z) >= AI.elbowRoomM * 0.8,
  );
}
