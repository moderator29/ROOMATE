/** Which places are inside the Overnight, for the game to mount its people and its desk. */

import {
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
} from '@roomate/content';

const INSIDE: ReadonlySet<string> = new Set([
  OVERNIGHT_LOBBY,
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_ROOM_904,
  OVERNIGHT_ROOF,
]);

export function isOvernightPlace(place: string): boolean {
  return INSIDE.has(place);
}
