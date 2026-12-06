/**
 * Where a raccoon comes out, in the place it has crossed into.
 *
 * The one rule of the whole transition system, and the reason there is no
 * code path per door: **the destination decides where you land, never the
 * portal.** Walking out of Flat 3B puts a raccoon wherever the third-floor
 * landing says, not wherever the flat's front door happens to be.
 *
 * On top of that sits one refinement, worked out from the data rather than
 * special-cased: if the destination has a portal leading back the way you
 * came, you come out at that portal's mouth — out of the lift at the lift
 * doors, off the stair at the foot of the flight — facing away from it, into
 * the room. Only when there is no such counterpart does the place's own
 * `arrival` answer, which is what happens stepping out onto a street.
 *
 * Pure, like the rest of this package: no clock, no random, no three.js.
 */

import type { PlaceId } from './address.js';
import { arrivalPosition, type WorldGraph } from './graph.js';

/** Degrees, as an interaction point gives them, into the radians a mover uses. */
export function radiansFromDegrees(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Where someone stands to use a thing, and which way they look at it. */
export interface Mouth {
  readonly x: number;
  readonly z: number;
  /** Degrees from +Z, the convention `InteractionPoint` uses. */
  readonly facing: number;
}

/** Where a raccoon appears, in the destination interior's own metres. */
export interface Landing {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, ready for `MoverState.facing`. */
  readonly facing: number;
}

/**
 * The landing point for a crossing.
 *
 * `mouth` is the counterpart portal's interaction point in the destination,
 * when the destination has one; `fallback` is the destination's own arrival,
 * which an outdoor place always uses.
 */
export function arriveThrough(mouth: Mouth | null, fallback: Landing): Landing {
  if (mouth === null) return fallback;
  return {
    x: mouth.x,
    z: mouth.z,
    // Standing at a door to use it means looking at it; coming through it
    // means looking the other way, into the room.
    facing: radiansFromDegrees(mouth.facing + 180),
  };
}

/** A place's own arrival, as a landing in that place's local metres. */
export function placeArrival(graph: WorldGraph, id: PlaceId): Landing {
  const node = graph.nodes.get(id);
  if (node === undefined) {
    const world = arrivalPosition(graph, id);
    return { x: world.x, z: world.z, facing: world.facing };
  }
  return { x: node.arrival.x, z: node.arrival.z, facing: node.arrival.facing };
}
