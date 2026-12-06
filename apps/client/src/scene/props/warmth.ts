/**
 * How warm each room reads.
 *
 * The flat is lit by one sun and one hemisphere, so a room cannot have its
 * own light without costing a draw call per room. Instead the warmth in the
 * data picks the colour of anything painted: the pools under the lamps and
 * the window, and the faint wash on the floor. The kitchen, the bathroom,
 * the laundry nook and the balcony come out cooler than the rooms people
 * live in, as they do on the in-game board.
 */

import {
  INTERIORS,
  PROPS,
  type InteriorObjectDef,
  type RoomWarmth,
} from '@roomate/content';

/**
 * Every interior the game can draw, read once: the builders only ever see an
 * object, not the room it stands in. A landing's rooms are keyed by place id
 * rather than by the flat's closed union, so this reads the whole registry
 * rather than one apartment — otherwise a stairwell would be lit like a
 * living room and the floors would all read the same.
 */
const BY_ROOM = new Map<string, RoomWarmth>(
  Object.values(INTERIORS).flatMap((interior) =>
    interior.rooms.map((room) => [room.id, room.warmth ?? 'warm'] as const),
  ),
);

export const warmthOf = (room: string): RoomWarmth => BY_ROOM.get(room) ?? 'warm';

/** The colour light takes in the room this object stands in. */
export const glowOf = (object: InteriorObjectDef): string =>
  warmthOf(object.room) === 'cool' ? PROPS.glowCool : PROPS.glowWarm;

/** How much of that colour is washed over the room's floor. */
export const WASH_OPACITY = 0.055;
