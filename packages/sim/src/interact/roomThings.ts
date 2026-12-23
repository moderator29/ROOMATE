/**
 * What a raccoon can do in a public room: sit in its seats, look at and read
 * what is in it. The client offers these on one gold key; the server counts
 * the same seats before it gives one to somebody.
 *
 * The seats come from the furniture (`points.ts`), the rest from
 * `ROOM_NOTICES`. Nothing here has an effect: no needs, no chores, no coins.
 */

import {
  HOLDS,
  INTERIORS,
  MOVEMENT,
  ROOM_NOTICES,
  type InteractionPoint,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { isWalkable, type Obstacles } from '../world/collision.js';
import { approachFor, kindRestAnchors, pointsOf, type PlacedPoint } from './points.js';
import { atTable, restFrameFor, type RestFrame } from './rest.js';

/** From this close he is offered it, in metres. */
const REACH_M = 1.6;
/** How far off a thing he stands to look at it, in metres. */
const STAND_OFF_M = 0.45;
const DEG = Math.PI / 180;

interface Spot {
  readonly x: number;
  readonly z: number;
}

export interface RoomThing {
  /** `sofa-lobby:seat:0`, or the object's own id. */
  readonly id: string;
  readonly does: 'sit' | 'look' | 'read';
  /** The object, told where he stands for this: `planApproach` walks him there. */
  readonly object: InteriorObjectDef & { readonly interactAt: InteractionPoint };
  /** Which of its seats, or 0. */
  readonly seat: number;
  /** Where the thing itself is: the cushion, not the sofa. */
  readonly at: Spot;
  /** What he makes of it. Nothing for a seat. */
  readonly line: string | null;
}

/** The seats of one piece, in the order the server numbers them. */
export function seatsOf(object: InteriorObjectDef): readonly PlacedPoint[] {
  if (object.kind === 'toilet') return [];
  return pointsOf(object)
    .filter((point) => point.use === 'seat')
    .slice(0, HOLDS.seatsAtMost);
}

/** Where he stands for a thing: where its author said, or the first of its sides with floor. */
function besides(object: InteriorObjectDef): readonly Spot[] {
  const from = object.interactAt;
  const sides = [0, 90, 270, 180].map((turn) => {
    const way = (object.rotation + turn) * DEG;
    const half = (turn % 180 === 0 ? object.depth : object.width) / 2;
    const off = half + MOVEMENT.radius + STAND_OFF_M;
    return { x: object.x + Math.sin(way) * off, z: object.z + Math.cos(way) * off };
  });
  return from === undefined ? sides : [from, ...sides];
}

function standing(object: InteriorObjectDef, spot: Spot, aim: Spot): RoomThing['object'] {
  const facing = Math.atan2(aim.x - spot.x, aim.z - spot.z) / DEG;
  return { ...object, interactAt: { x: spot.x, z: spot.z, facing } };
}

/** Everything there is to do in a public room that he can walk up to. */
export function roomThings(room: InteriorDef, obstacles: Obstacles): readonly RoomThing[] {
  const canStand = (x: number, z: number): boolean => isWalkable(x, z, MOVEMENT.radius, obstacles);
  const things: RoomThing[] = [];
  for (const object of room.objects) {
    seatsOf(object).forEach((point, seat) => {
      const spot = approachFor(point, canStand);
      if (!canStand(spot.x, spot.z)) return;
      const at = { x: point.x, z: point.z };
      const stood = standing(object, spot, at);
      things.push({ id: point.id, does: 'sit', object: stood, seat, at, line: null });
    });
  }
  for (const { objectId, does, line } of ROOM_NOTICES[room.id] ?? []) {
    const object = room.objects.find(({ id }) => id === objectId);
    const spot = object && besides(object).find(({ x, z }) => canStand(x, z));
    if (object === undefined || spot === undefined) continue;
    const at = { x: object.x, z: object.z };
    things.push({ id: objectId, does, object: standing(object, spot, at), seat: 0, at, line });
  }
  return things;
}

/** The nearest thing he could do from here, or null. A seat `taken` says is somebody's is not one. */
export function nearestThing(
  things: readonly RoomThing[],
  from: Spot,
  taken: (thing: RoomThing) => boolean,
): RoomThing | null {
  let best: RoomThing | null = null;
  let least = Infinity;
  for (const thing of things) {
    const spot = thing.object.interactAt;
    const walk = Math.hypot(spot.x - from.x, spot.z - from.z);
    if (walk > REACH_M) continue;
    /* Two seats can share a spot to stand: the nearer cushion is the one he means. */
    const far = walk + Math.hypot(thing.at.x - from.x, thing.at.z - from.z) * 0.01;
    if (far >= least || taken(thing)) continue;
    least = far;
    best = thing;
  }
  return best;
}

/** How a body sits in seat number `seat` of a piece, or null when it has no such seat. */
export function seatFrameIn(room: InteriorDef, objectId: string, seat: number): RestFrame | null {
  const object = room.objects.find(({ id }) => id === objectId);
  if (object === undefined || seat < 0 || seat >= seatsOf(object).length) return null;
  const frame = restFrameFor({ ...object, restAt: kindRestAnchors(object, 'sit') }, 'sit', seat);
  return frame === undefined ? null : atTable(frame, room.objects);
}

/** The seats of a thing in a public place, for the server: null when the place has no such thing. */
export function publicSeats(
  place: string,
  objectId: string,
): { readonly seats: readonly PlacedPoint[] } | 'no-room' | null {
  const room = INTERIORS[place];
  if (room === undefined) return 'no-room';
  const object = room.objects.find(({ id }) => id === objectId);
  return object === undefined ? null : { seats: seatsOf(object) };
}
