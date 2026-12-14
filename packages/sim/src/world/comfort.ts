/**
 * How comfortable the air in a room is: the hour, the room, and whatever is
 * turning or humming in it. The numbers are `COMFORT` in `packages/content`.
 *
 * Pure, like every rule here: the same minute, room and appliances give the
 * same answer on the client and the server.
 */

import {
  COMFORT,
  type Comfort,
  type InteriorObjectDef,
  type InteriorRoomDef,
  type NeedKey,
} from '@roomate/content';

const MINUTES_PER_DAY = 1440;

/** How hot the inside of a building is at this minute, 0 to 1, between the hours. */
export function heatAt(minuteOfDay: number): number {
  const curve = COMFORT.heatByHour;
  const minute = ((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hour = Math.floor(minute / 60);
  const t = (minute - hour * 60) / 60;
  const from = curve[hour] ?? 0;
  const to = curve[(hour + 1) % curve.length] ?? from;
  return from + (to - from) * t;
}

/** Whether an object stands in a room's footprint. */
function inRoom(object: InteriorObjectDef, room: InteriorRoomDef): boolean {
  return (
    object.x >= room.x[0] && object.x <= room.x[1] && object.z >= room.z[0] && object.z <= room.z[1]
  );
}

/** How much heat the appliances that are on take out of a room. */
export function coolingIn(room: InteriorRoomDef, objects: readonly InteriorObjectDef[]): number {
  let total = 0;
  for (const object of objects) {
    if (object.powered !== true || !inRoom(object, room)) continue;
    const cools: Partial<Record<string, number>> = COMFORT.cooling;
    total += cools[object.kind] ?? 0;
  }
  return total;
}

/** A room's heat at this minute, after its own warmth and its appliances. */
export function roomHeat(
  minuteOfDay: number,
  room: InteriorRoomDef,
  objects: readonly InteriorObjectDef[],
): number {
  const lean = room.warmth === 'cool' ? COMFORT.coolRoom : COMFORT.warmRoom;
  return Math.max(0, heatAt(minuteOfDay) + lean - coolingIn(room, objects));
}

export function comfortOf(heat: number): Comfort {
  if (heat > COMFORT.hot) return 'hot';
  if (heat > COMFORT.stuffy) return 'stuffy';
  return 'comfortable';
}

/** What a room's air does to the needs it touches, as decay multipliers. */
export function comfortDrain(comfort: Comfort): Partial<Record<NeedKey, number>> {
  return comfort === 'comfortable' ? {} : COMFORT.drain[comfort];
}

/** The comfort of the room at a point, or comfortable outside every room. */
export function comfortAt(
  interior: {
    readonly rooms: readonly InteriorRoomDef[];
    readonly objects: readonly InteriorObjectDef[];
  },
  x: number,
  z: number,
  minuteOfDay: number,
): Comfort {
  const room = interior.rooms.find((r) => x >= r.x[0] && x < r.x[1] && z >= r.z[0] && z < r.z[1]);
  return room === undefined
    ? 'comfortable'
    : comfortOf(roomHeat(minuteOfDay, room, interior.objects));
}
