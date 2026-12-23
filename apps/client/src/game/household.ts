/**
 * Who lives in Flat 3B: the player, and the roommates content names.
 *
 * The flat's household is fixed by `ROOMMATES` in `@roomate/content` — the
 * same list the simulation spawns its agents from — plus the raccoon the
 * player is. It is not the playable cast: since 9 December a player can be
 * any of nine modelled raccoons, and while this list was built from that
 * cast the roommate counter read "9/4" and then "10/4". Which raccoon a
 * player looks like is their choice; who shares the kitchen is the flat's.
 */

import { FLAT_3B, getCharacter, type CharacterId, type RoommateDef } from '@roomate/content';
import { flatCast, seedFromString } from '@roomate/sim';
import type { Roommate } from './store.ts';

/** The AI roommates of a flat played from its own seed: the same cast the simulation spawns. */
export function houseCast(
  playerId?: CharacterId,
  seed: string = FLAT_3B.id,
): readonly RoommateDef[] {
  return flatCast(FLAT_3B.sleeps, seedFromString(`${seed}-cast`), playerId);
}

export function startingRoommates(
  playerId?: CharacterId,
  cast: readonly RoommateDef[] = houseCast(playerId),
): Roommate[] {
  const others = cast.map((def) => def.id).filter((id) => id !== playerId);
  const ids = playerId === undefined ? others : [playerId, ...others];
  return ids.slice(0, FLAT_3B.sleeps).map((id, index) => ({
    id,
    name: getCharacter(id).name,
    level: 5 - index,
    online: true,
    host: index === 0,
    doing: '',
    /* A stranger until the flat has run a tick and said otherwise. */
    mark: 'question',
    met: false,
  }));
}
