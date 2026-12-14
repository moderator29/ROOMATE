/**
 * Where the proof pack stands a raccoon at the Overnight (`?at=the-overnight…`,
 * dev only, through `world/venue/stands.ts`). Every spot is one a portal or
 * a walk could reach; nothing is skipped and nothing is bought.
 */

import {
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_IDS,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
  interiorAt,
} from '@roomate/content';
import type { DistrictLayout, Landing } from '@roomate/world';
import { overnightAcrossStand, overnightFrontStand } from './overnightFront.ts';

const NORTH = Math.PI;

function at(place: string, objectId: string): Landing | null {
  const spot = interiorAt(place)?.objects.find((o) => o.id === objectId)?.interactAt;
  if (spot === undefined) return null;
  return { x: spot.x, z: spot.z, facing: (spot.facing * Math.PI) / 180 };
}

export function overnightStand(
  layout: DistrictLayout,
  id: string,
): { readonly place: string; readonly landing: Landing } | null {
  if (id === 'the-overnight-across') {
    const stand = overnightAcrossStand(layout);
    return stand === null ? null : { place: layout.def.id, landing: stand };
  }
  if (id === 'the-overnight-front') {
    const stand = overnightFrontStand(layout);
    return stand === null ? null : { place: layout.def.id, landing: stand };
  }
  const table: Readonly<Record<string, { place: string; landing: Landing | null }>> = {
    'the-overnight': { place: OVERNIGHT_LOBBY, landing: at(OVERNIGHT_LOBBY, OVERNIGHT_IDS.desk) },
    'the-overnight-lobby': { place: OVERNIGHT_LOBBY, landing: { x: 7.2, z: 11.2, facing: NORTH } },
    'the-overnight-lifts': {
      place: OVERNIGHT_LOBBY,
      landing: at(OVERNIGHT_LOBBY, OVERNIGHT_IDS.liftLobbyA),
    },
    'the-overnight-9': {
      place: OVERNIGHT_FLOOR_9,
      landing: at(OVERNIGHT_FLOOR_9, OVERNIGHT_IDS.door904),
    },
    'the-overnight-904': { place: OVERNIGHT_ROOM_904, landing: { x: 6.4, z: 5.9, facing: NORTH } },
    'the-overnight-bed': {
      place: OVERNIGHT_ROOM_904,
      landing: at(OVERNIGHT_ROOM_904, OVERNIGHT_IDS.bed),
    },
    'the-overnight-roof': { place: OVERNIGHT_ROOF, landing: { x: 16.6, z: 12.0, facing: NORTH } },
    'the-overnight-bar': { place: OVERNIGHT_ROOF, landing: at(OVERNIGHT_ROOF, OVERNIGHT_IDS.bar) },
    'the-overnight-terrace': { place: OVERNIGHT_ROOF, landing: { x: 9.0, z: 12.0, facing: NORTH } },
  };
  const found = table[id];
  if (found === undefined || found.landing === null) return null;
  return { place: found.place, landing: found.landing };
}
