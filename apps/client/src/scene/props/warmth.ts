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

import { FLAT_3B, PROPS, type ObjectDef, type RoomId, type RoomWarmth } from '@roomate/content';

/** One flat, read once: the builders only ever see an object, not a room. */
const BY_ROOM = new Map<RoomId, RoomWarmth>(
  FLAT_3B.rooms.map((room) => [room.id, room.warmth ?? 'warm']),
);

export const warmthOf = (room: RoomId): RoomWarmth => BY_ROOM.get(room) ?? 'warm';

/** The colour light takes in the room this object stands in. */
export const glowOf = (object: ObjectDef): string =>
  warmthOf(object.room) === 'cool' ? PROPS.glowCool : PROPS.glowWarm;

/** How much of that colour is washed over the room's floor. */
export const WASH_OPACITY = 0.055;
