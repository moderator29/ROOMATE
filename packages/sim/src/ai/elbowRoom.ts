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

import { AI, type AnimHint, type InteriorDef, type InteriorObjectDef } from '@roomate/content';
import { findInteraction } from '../interact/catalogue.js';
import { interactSpot } from '../interact/interact.js';
import { freeSeat, restFrameFor } from '../interact/rest.js';
import { seatsTaken, type Reservations } from './reservations.js';
import type { Agent } from './types.js';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where a body using this object is: on its seat or its mattress, or stood at its spot. */
function bodyOn(object: InteriorObjectDef, anims: readonly AnimHint[], seat: number): Spot {
  for (const anim of anims) {
    const frame = restFrameFor(object, anim, seat);
    if (frame !== undefined) return { x: frame.origin.x, z: frame.origin.z };
  }
  return interactSpot(object);
}

/** The object and seat a reservation's slot names. */
function claimOf(slot: string): { readonly objectId: string; readonly seat: number } {
  const hash = slot.indexOf('#');
  if (hash < 0) return { objectId: slot, seat: 0 };
  return { objectId: slot.slice(0, hash), seat: Number.parseInt(slot.slice(hash + 1), 10) || 0 };
}

/** False when using `object` would stand or sit this raccoon inside somebody on another object. */
export function hasElbowRoom(
  apartment: InteriorDef,
  reservations: Reservations,
  claimantId: string,
  object: InteriorObjectDef,
  anim: AnimHint,
): boolean {
  const seat = freeSeat(object, anim, seatsTaken(reservations, object.id, claimantId)) ?? 0;
  const mine = bodyOn(object, [anim], seat);
  for (const [slot, holder] of Object.entries(reservations)) {
    if (holder === claimantId) continue;
    const claim = claimOf(slot);
    if (claim.objectId === object.id) continue;
    const other = apartment.objects.find((o) => o.id === claim.objectId);
    if (other === undefined) continue;
    const theirs = bodyOn(other, ['sit', 'lie'], claim.seat);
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
  const object =
    agent.activity === 'using'
      ? apartment.objects.find((o) => o.id === agent.targetObjectId)
      : undefined;
  const def =
    object === undefined || agent.verb === null
      ? undefined
      : findInteraction(object.kind, agent.verb);
  const frame =
    object === undefined || def === undefined
      ? undefined
      : restFrameFor(object, def.anim, agent.seat);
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
  who: Pick<Agent, 'seat' | 'mover'> & { readonly id: string },
  object: InteriorObjectDef,
  anim: AnimHint,
  bodies: readonly Body[],
): boolean {
  const mine = restFrameFor(object, anim, who.seat)?.origin ?? who.mover;
  return bodies.every(
    (body) =>
      body.id === who.id || Math.hypot(body.x - mine.x, body.z - mine.z) >= AI.elbowRoomM * 0.8,
  );
}
