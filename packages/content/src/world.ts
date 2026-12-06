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
  corridor: 'Four doors and no space to pass.',
  laundry: 'The washer, and the mountain beside it.',
  'bedroom-a': 'A bed somebody claimed first.',
  'bedroom-b': 'The second bed. Smaller, quieter.',
  balcony: 'Three plants and the only fresh air.',
  bathroom: 'One shower, four raccoons, no system.',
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

/**
 * The map's read interface.
 *
 * The founder wants four views of one connected world — world, city,
 * district, and the building with its interiors — drawn by one component
 * that knows nothing about where the places came from. So the screen asks a
 * `MapSource` for a view and renders whatever it is handed; a world graph
 * from another package implements the same two methods and the map grows by
 * data arriving rather than by the view being rewritten.
 *
 * One rule governs every implementation: a place is only listed when a
 * player can actually reach it. `reachable` false means draw it as scenery
 * and never offer it as a destination.
 *
 * The contract is written up in `docs/contracts/MAP-READ-CONTRACT.md`.
 */
export type MapLevel = 'world' | 'city' | 'district' | 'building';

/** Coarsest first. A source lists the ones it can honestly populate. */
export const MAP_LEVELS: readonly MapLevel[] = ['world', 'city', 'district', 'building'];

/** What each level is called on the level picker. Two words at most. */
export const MAP_LEVEL_LABEL: Readonly<Record<MapLevel, string>> = {
  world: 'World',
  city: 'City',
  district: 'District',
  building: 'Building',
};

/** One place a map can draw, whoever produced it. */
export interface MapPlace {
  readonly id: string;
  /** How it is tinted and what it is. Unknown kinds draw as a plain place. */
  readonly kind: string;
  readonly level: MapLevel;
  /** The place this one sits inside, or null at the top of its level. */
  readonly parentId: string | null;
  readonly name: string;
  /** What happens there. Twelve words or fewer. */
  readonly line: string;
  /** False means scenery: drawn, never offered as a destination. */
  readonly reachable: boolean;
  /** Footprint on the parent's plan, in that plan's own units. */
  readonly rect: Rect | null;
  /** A point, for a place with no footprint. */
  readonly at: { readonly x: number; readonly z: number } | null;
  /** True when this place can be opened to show what is inside it. */
  readonly hasInside: boolean;
}

/** One drawable plan: what is inside one parent, at one level. */
export interface MapView {
  readonly level: MapLevel;
  /** The place being looked inside, or null at the top. */
  readonly parent: MapPlace | null;
  /** Plan extents, in the units the places' rects are given in. */
  readonly width: number;
  readonly depth: number;
  readonly places: readonly MapPlace[];
}

/** Where a map gets its places. Implemented by content today, by the world
 * graph tomorrow; the screen never knows which. */
export interface MapSource {
  /** The levels this source can honestly populate, coarsest first. */
  readonly levels: () => readonly MapLevel[];
  /** A view at a level, inside a parent place when one is given. */
  readonly view: (level: MapLevel, parentId?: string | null) => MapView | null;
}

/** One area of the world, as a place on the level above it. */
function areaAsPlace(area: WorldAreaDef): MapPlace {
  return {
    id: area.id,
    kind: 'unit',
    level: 'building',
    parentId: null,
    name: area.name,
    line: area.line,
    reachable: true,
    rect: null,
    at: null,
    hasInside: true,
  };
}

function placeOf(area: WorldAreaDef, place: WorldPlaceDef): MapPlace {
  return {
    id: place.id,
    kind: place.kind,
    level: 'building',
    parentId: area.id,
    name: place.name,
    line: place.line,
    reachable: true,
    rect: place.rect,
    at: null,
    hasInside: false,
  };
}

/**
 * The map source the shell ships with: the areas a player can reach today,
 * drawn at the building level. It populates no other level, so the map shows
 * no picker until something else can fill one.
 */
export const worldMapSource: MapSource = {
  levels: () => (WORLD_AREAS.length > 0 ? ['building'] : []),
  view: (level, parentId) => {
    if (level !== 'building') return null;
    const area =
      parentId === undefined || parentId === null
        ? WORLD_AREAS[0]
        : WORLD_AREAS.find((candidate) => candidate.id === parentId);
    if (area === undefined) return null;
    return {
      level: 'building',
      parent: areaAsPlace(area),
      width: area.width,
      depth: area.depth,
      places: area.places.map((place) => placeOf(area, place)),
    };
  },
};
