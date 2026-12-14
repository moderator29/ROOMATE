/**
 * Fittings every home gets from Lane 7's kit, laid out from the rooms so no
 * room is forgotten: a flush ceiling light in the middle of each.
 */

import type { InteriorObjectDef, InteriorRoomDef } from '../apartment/types.js';
import { INTERIOR_KIT } from '../interior/kit.js';

/** One flush light per room, centred, at the kit's ceiling. */
export function ceilingLights(rooms: readonly InteriorRoomDef[]): InteriorObjectDef[] {
  return rooms.map((room) => ({
    id: `ceiling-light-${room.id}`,
    kind: 'ceiling-light',
    room: room.id,
    x: (room.x[0] + room.x[1]) / 2,
    z: (room.z[0] + room.z[1]) / 2,
    width: 0.36,
    depth: 0.36,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
    rotation: 0,
    solid: false,
  }));
}
