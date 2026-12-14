/**
 * Where the proof pack stands a raccoon at the Lantern (`?at=the-lantern…`,
 * dev only, through `world/venue/stands.ts`). Every spot is one a portal or
 * a walk could reach; nothing is skipped and nothing is bought.
 */

import {
  LANTERN_FLOOR_9,
  LANTERN_IDS,
  LANTERN_LOBBY,
  LANTERN_ROOF,
  LANTERN_ROOM_904,
  interiorAt,
} from '@roomate/content';
import type { DistrictLayout, Landing } from '@roomate/world';
import { lanternFrontStand } from './lanternFront.ts';

const NORTH = Math.PI;

function at(place: string, objectId: string): Landing | null {
  const spot = interiorAt(place)?.objects.find((o) => o.id === objectId)?.interactAt;
  if (spot === undefined) return null;
  return { x: spot.x, z: spot.z, facing: (spot.facing * Math.PI) / 180 };
}

export function lanternStand(
  layout: DistrictLayout,
  id: string,
): { readonly place: string; readonly landing: Landing } | null {
  if (id === 'the-lantern-front') {
    const stand = lanternFrontStand(layout);
    return stand === null ? null : { place: layout.def.id, landing: stand };
  }
  const table: Readonly<Record<string, { place: string; landing: Landing | null }>> = {
    'the-lantern': { place: LANTERN_LOBBY, landing: at(LANTERN_LOBBY, LANTERN_IDS.desk) },
    'the-lantern-lobby': { place: LANTERN_LOBBY, landing: { x: 7.2, z: 11.2, facing: NORTH } },
    'the-lantern-lifts': { place: LANTERN_LOBBY, landing: at(LANTERN_LOBBY, LANTERN_IDS.liftLobbyA) },
    'the-lantern-9': { place: LANTERN_FLOOR_9, landing: at(LANTERN_FLOOR_9, LANTERN_IDS.door904) },
    'the-lantern-904': { place: LANTERN_ROOM_904, landing: { x: 6.4, z: 5.9, facing: NORTH } },
    'the-lantern-bed': { place: LANTERN_ROOM_904, landing: at(LANTERN_ROOM_904, LANTERN_IDS.bed) },
    'the-lantern-roof': { place: LANTERN_ROOF, landing: { x: 16.6, z: 12.0, facing: NORTH } },
    'the-lantern-bar': { place: LANTERN_ROOF, landing: at(LANTERN_ROOF, LANTERN_IDS.bar) },
    'the-lantern-terrace': { place: LANTERN_ROOF, landing: { x: 9.0, z: 12.0, facing: NORTH } },
  };
  const found = table[id];
  if (found === undefined || found.landing === null) return null;
  return { place: found.place, landing: found.landing };
}
