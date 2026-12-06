/**
 * The world graph, as the map reads it.
 *
 * This is the adapter `docs/contracts/MAP-READ-CONTRACT.md` specifies field
 * by field: a `PlaceNode` becomes a `MapPlace`, and the view's level comes
 * from the **parent's** kind, because a view is the inside of one place. The
 * map screen implements one drawing and asks this for four different views;
 * nothing in the screen knows what a district is.
 *
 * Two rules it keeps, both from the world directive:
 *
 * - `status: 'open'` is the only reachable place. `listed` and `closed` are
 *   drawn, named, and never offered as a destination — and each carries its
 *   own line saying what it is, which is what makes a world bigger than the
 *   built part honest rather than a grid of grey tiles.
 * - A level with no parent that has children is not listed at all, so an
 *   empty view can never be reached.
 */

import {
  MAP_LEVELS,
  findPlace,
  type MapLevel,
  type MapPlace,
  type MapSource,
  type MapView,
} from '@roomate/content';
import {
  ancestryOf,
  childrenOf,
  leafOf,
  parentOf,
  placeId,
  type PlaceKind,
  type PlaceNode,
  type WorldGraph,
} from '@roomate/world';
import { WORLD } from '../world/place/arrive.ts';

/** Which view a place's children belong to, by the place's own kind. */
const LEVEL_OF_PARENT: Readonly<Record<PlaceKind, MapLevel | null>> = {
  country: 'world',
  city: 'city',
  district: 'district',
  block: 'district',
  building: 'building',
  floor: 'building',
  unit: 'building',
  room: null,
};

/** The kinds of place whose insides make up each level's views. */
const PARENTS_OF_LEVEL: Readonly<Record<MapLevel, readonly PlaceKind[]>> = {
  world: ['country'],
  city: ['city'],
  district: ['district', 'block'],
  building: ['building', 'floor', 'unit'],
};

/** Padding round a view's plan, as a fraction of its longest side. */
const PLAN_MARGIN = 0.06;

function levelOf(node: PlaceNode): MapLevel | null {
  return LEVEL_OF_PARENT[node.kind];
}

/**
 * What a place is tinted as.
 *
 * Its kind, except for a room: a kitchen and a bathroom have to read apart
 * at a glance on a phone-sized plan, and the apartment data already says
 * which is which. `kind` is a free string on the contract, so this costs the
 * contract nothing and keeps the flat's plan the colour it already was.
 */
function tintOf(node: PlaceNode): string {
  if (node.kind !== 'room') return node.kind;
  return findPlace(leafOf(node.id))?.kind ?? node.kind;
}

/**
 * What a place says about itself.
 *
 * The world graph builds the flat's rooms off the apartment data and gives
 * them all the same placeholder line, which on a list of nine rooms reads as
 * filler. The apartment's own one-liners exist and are better, so a room
 * borrows its line the same way it borrows its tint.
 */
function lineOf(node: PlaceNode): string {
  if (node.kind !== 'room') return node.line;
  return findPlace(leafOf(node.id))?.line ?? node.line;
}

/** One place, as the map draws it. The contract's table, in code. */
export function mapPlaceOf(graph: WorldGraph, node: PlaceNode): MapPlace {
  const parent = node.parent === null ? null : graph.nodes.get(node.parent);
  const level = parent === undefined || parent === null ? 'world' : (levelOf(parent) ?? 'building');
  const footprint = node.size.width > 0 && node.size.depth > 0;
  return {
    id: node.id,
    kind: tintOf(node),
    level,
    parentId: node.parent,
    name: node.name,
    line: lineOf(node),
    reachable: node.status === 'open',
    rect: footprint
      ? {
          x: [node.position.x - node.size.width / 2, node.position.x + node.size.width / 2],
          z: [node.position.z - node.size.depth / 2, node.position.z + node.size.depth / 2],
        }
      : null,
    at: footprint ? null : { x: node.position.x, z: node.position.z },
    hasInside: node.children.length > 0,
  };
}

/**
 * The plan a view is drawn on: the box its places actually occupy.
 *
 * Framing by what is inside rather than by the parent's own footprint is
 * what lets one drawing hold a floor plan whose rooms start at zero and a
 * country whose cities are kilometres from the origin. The margin keeps a
 * place's edge off the frame.
 */
function extentsOf(places: readonly MapPlace[]): {
  readonly width: number;
  readonly depth: number;
  readonly originX: number;
  readonly originZ: number;
} {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  for (const place of places) {
    const x = place.rect?.x ?? [place.at?.x ?? 0, place.at?.x ?? 0];
    const z = place.rect?.z ?? [place.at?.z ?? 0, place.at?.z ?? 0];
    minX = Math.min(minX, x[0]);
    maxX = Math.max(maxX, x[1]);
    minZ = Math.min(minZ, z[0]);
    maxZ = Math.max(maxZ, z[1]);
  }
  if (!Number.isFinite(minX)) return { width: 1, depth: 1, originX: 0, originZ: 0 };
  const margin = Math.max(Math.max(maxX - minX, maxZ - minZ) * PLAN_MARGIN, 0.001);
  return {
    width: maxX - minX + margin * 2,
    depth: maxZ - minZ + margin * 2,
    originX: minX - margin,
    originZ: minZ - margin,
  };
}

/**
 * Where a view's plan starts, in the units its rects are given in.
 *
 * `MapView` promises extents only, which is enough for a room plan that
 * begins at zero. A country's cities do not begin at zero, so the drawing is
 * handed the origin as well — a `PlanView` is a `MapView` with that one
 * extra field, so the contract's shape is still exactly what a source
 * returns and the screen simply knows a little more.
 */
export interface PlanOrigin {
  readonly x: number;
  readonly z: number;
}

export interface PlanView extends MapView {
  readonly origin: PlanOrigin;
}

function planViewOf(graph: WorldGraph, parent: PlaceNode): PlanView | null {
  const level = levelOf(parent);
  if (level === null) return null;
  const children = childrenOf(graph, parent.id);
  if (children.length === 0) return null;
  const places = children.map((child) => mapPlaceOf(graph, child));
  const extents = extentsOf(places);
  return {
    level,
    parent: mapPlaceOf(graph, parent),
    width: extents.width,
    depth: extents.depth,
    places,
    origin: { x: extents.originX, z: extents.originZ },
  };
}

/** Every place whose inside is a view at this level. */
export function parentsAtLevel(graph: WorldGraph, level: MapLevel): readonly PlaceNode[] {
  const kinds = PARENTS_OF_LEVEL[level];
  const out: PlaceNode[] = [];
  for (const node of graph.nodes.values()) {
    if (kinds.includes(node.kind) && node.children.length > 0) out.push(node);
  }
  return out;
}

/**
 * The place whose inside the map should show at this level, for a player
 * standing here.
 *
 * Their own address, read at that level: the city they are in, the district
 * they are in, their own building. Where a level covers more than one kind
 * of place — a district level draws a district and also a block — it opens
 * at the first kind, the broader one, and the player taps inwards from
 * there. That way a level always answers the same question, and the way in
 * is the same tap everywhere.
 */
export function parentForLevel(
  graph: WorldGraph,
  level: MapLevel,
  standingIn: string,
): PlaceNode | null {
  const candidates = parentsAtLevel(graph, level);
  if (candidates.length === 0) return null;
  const here = asPlaceId(standingIn);
  if (here !== null) {
    const chain = ancestryOf(here);
    for (const kind of PARENTS_OF_LEVEL[level]) {
      const found = candidates.find(
        (candidate) => candidate.kind === kind && chain.includes(candidate.id),
      );
      if (found !== undefined) return found;
    }
  }
  return candidates[0] ?? null;
}

/** A string as a place id, or null when it is not one. */
export function asPlaceId(value: string): ReturnType<typeof placeId> | null {
  try {
    return placeId(...value.split('/'));
  } catch {
    return null;
  }
}

/** The place one level out, as the map's back button needs it. */
export function parentViewId(id: string): string | null {
  const here = asPlaceId(id);
  if (here === null) return null;
  const up = parentOf(here);
  return up === null ? null : up;
}

/** A map source over any world graph. The screen is given one of these. */
export function graphMapSource(graph: WorldGraph): MapSource {
  return {
    levels: () => MAP_LEVELS.filter((level) => parentsAtLevel(graph, level).length > 0),
    view: (level, parentId) => {
      if (parentId !== undefined && parentId !== null) {
        const id = asPlaceId(parentId);
        const node = id === null ? undefined : graph.nodes.get(id);
        if (node === undefined) return null;
        if (levelOf(node) !== level) return null;
        return planViewOf(graph, node);
      }
      for (const candidate of parentsAtLevel(graph, level)) {
        const view = planViewOf(graph, candidate);
        if (view !== null) return view;
      }
      return null;
    },
  };
}

/** The one the shell ships with: the seed world, four levels of it. */
export const worldGraphMapSource: MapSource = graphMapSource(WORLD);

/**
 * The view the screen draws: the inside of one place, at one level.
 *
 * Same answer as the `MapSource`'s own `view`, with the plan's origin
 * carried along. The source is the contract; this is the contract plus the
 * one number an SVG needs to put a city on screen.
 */
export function planViewAt(
  graph: WorldGraph,
  level: MapLevel,
  parentId?: string | null,
): PlanView | null {
  if (parentId !== undefined && parentId !== null) {
    const id = asPlaceId(parentId);
    const node = id === null ? undefined : graph.nodes.get(id);
    if (node === undefined || levelOf(node) !== level) return null;
    return planViewOf(graph, node);
  }
  for (const candidate of parentsAtLevel(graph, level)) {
    const view = planViewOf(graph, candidate);
    if (view !== null) return view;
  }
  return null;
}
