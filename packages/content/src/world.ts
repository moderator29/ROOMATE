/**
 * The world, as a map can draw it.
 *
 * ROOMATE's world is a building, not one flat: `docs/global/12-WORLD-AREAS.md`
 * puts Home first and the residential building's shared parts — stair,
 * landing, bin store, roof — second, as the only route in and out. So the map
 * is a graph of areas, each with places inside it and exits between them,
 * rather than a floor plan of Flat 3B with the walls hardcoded.
 *
 * One rule governs what goes in here: an area is listed only when a player
 * can actually get to it. A door that cannot be opened yet is a door in the
 * world, never a pin on the map — CLAUDE.md section 6 bars filler, and a pin
 * to nowhere is filler with better art. As the building opens up, areas are
 * added to `WORLD_AREAS` and the map grows without being rewritten.
 */

import { FLAT_3B } from './apartment/flat-3b.js';
import type { Rect, RoomId } from './apartment/types.js';

/** What a place is for, which is how the map tints it. */
export type PlaceKind = 'living' | 'cook' | 'wet' | 'sleep' | 'outside' | 'shared';

export interface WorldPlaceDef {
  readonly id: string;
  /** What the place is called. Two or three words. */
  readonly name: string;
  /** What happens there. Twelve words or fewer. */
  readonly line: string;
  readonly kind: PlaceKind;
  /** Where it sits on the area's plan, in metres. */
  readonly rect: Rect;
}

export interface WorldExitDef {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  /** What the player walks through. */
  readonly name: string;
}

export interface WorldAreaDef {
  readonly id: string;
  readonly name: string;
  /** One line under the area's name. Twelve words or fewer. */
  readonly line: string;
  /** Plan size in metres, for the map to scale to. */
  readonly width: number;
  readonly depth: number;
  readonly places: readonly WorldPlaceDef[];
  /** Ways out of this area, to areas that are themselves listed. */
  readonly exits: readonly WorldExitDef[];
}

/** What each room of Flat 3B is for, in the player's words. */
const FLAT_LINE: Readonly<Record<RoomId, string>> = {
  hall: 'The front door, the keys, the shoes.',
  living: 'Sofa, telly, and most of the arguments.',
  kitchen: 'Where the rent is cooked and the sink fills.',
  corridor: 'Five doors and no space to pass.',
  laundry: 'The washer, and the mountain beside it.',
  'bedroom-a': 'A bed somebody claimed first.',
  'bedroom-b': 'The second bed. Smaller, quieter.',
  balcony: 'Three plants and the only fresh air.',
  bathroom: 'One shower, four raccoons, no system.',
  study: 'A library wall, a big desk, and nobody reading.',
  terrace: 'Rattan, palms, and the lane below.',
  'bedroom-c': 'Her room. Labelled, filed, except one chair.',
  dressing: 'Rails, a mirror, and her bags on display.',
};

/** How each room reads on the map. Wet rooms and beds are tinted apart. */
const FLAT_KIND: Readonly<Record<RoomId, PlaceKind>> = {
  hall: 'shared',
  living: 'living',
  kitchen: 'cook',
  corridor: 'shared',
  laundry: 'wet',
  'bedroom-a': 'sleep',
  'bedroom-b': 'sleep',
  balcony: 'outside',
  bathroom: 'wet',
  study: 'living',
  terrace: 'outside',
  'bedroom-c': 'sleep',
  dressing: 'sleep',
};

/**
 * Area 1: home. Built straight off the apartment data the simulation walks
 * about in, so a wall moved there moves here too.
 */
const FLAT_AREA: WorldAreaDef = {
  id: FLAT_3B.id,
  name: FLAT_3B.name,
  line: 'Home. Four raccoons, one kitchen, rent every week.',
  width: FLAT_3B.width,
  depth: FLAT_3B.depth,
  places: FLAT_3B.rooms.map((room) => ({
    id: room.id,
    name: room.name,
    line: FLAT_LINE[room.id],
    kind: FLAT_KIND[room.id],
    rect: { x: room.x, z: room.z },
  })),
  /*
   * None yet. The landing beyond the front door is being built; the day a
   * player can walk out onto it, it is appended to WORLD_AREAS and an exit
   * through the front door is added here. Nothing else changes.
   */
  exits: [],
};

/** Every area a player can reach today, in the order the map draws them. */
export const WORLD_AREAS: readonly WorldAreaDef[] = [FLAT_AREA];

export function getArea(id: string): WorldAreaDef | undefined {
  return WORLD_AREAS.find((area) => area.id === id);
}

/** The place a point on an area's plan falls in, or null between two. */
export function placeAt(area: WorldAreaDef, x: number, z: number): WorldPlaceDef | null {
  return (
    area.places.find(
      (place) =>
        x >= place.rect.x[0] && x < place.rect.x[1] && z >= place.rect.z[0] && z < place.rect.z[1],
    ) ?? null
  );
}

/** The place with this id, wherever in the world it is. */
export function findPlace(placeId: string): WorldPlaceDef | null {
  for (const area of WORLD_AREAS) {
    const found = area.places.find((place) => place.id === placeId);
    if (found !== undefined) return found;
  }
  return null;
}

/**
 * The place a piece of the flat's furniture stands in: which room a bed is
 * in, for instance, so a screen never has to walk the object table itself.
 */
export function placeOfObject(objectId: string): WorldPlaceDef | null {
  const object = FLAT_3B.objects.find((candidate) => candidate.id === objectId);
  if (object === undefined) return null;
  return findPlace(object.room);
}
