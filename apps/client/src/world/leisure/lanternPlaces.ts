/** Which places are inside the Lantern, for the game to mount its people and its desk. */

import {
  LANTERN_FLOOR_9,
  LANTERN_LOBBY,
  LANTERN_ROOF,
  LANTERN_ROOM_904,
} from '@roomate/content';

const INSIDE: ReadonlySet<string> = new Set([
  LANTERN_LOBBY,
  LANTERN_FLOOR_9,
  LANTERN_ROOM_904,
  LANTERN_ROOF,
]);

export function isLanternPlace(place: string): boolean {
  return INSIDE.has(place);
}
