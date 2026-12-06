/**
 * The world graph: every place, its parent, its children and where it stands.
 *
 * This is the spine. The map draws it, travel costs are measured across it,
 * spawning reads it, multiplayer rooms are keyed by it and a save file names
 * places in it. It is built once from data and then only read, so a lookup is
 * a Map hit rather than a search.
 */

import {
  placeId,
  type PlaceId,
  type PlaceKind,
  ancestryOf,
  contains,
  depthOf,
  kindAtDepth,
  parentOf,
} from './address.js';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Footprint {
  readonly width: number;
  readonly depth: number;
}

/**
 * Whether a player can go there today.
 * `listed` is a pin on the map with an honest line, never "coming soon".
 */
export type PlaceStatus = 'open' | 'closed' | 'listed';

/** What a player does at a place, if anything. Set by hand, never generated. */
export interface VenueRef {
  /** One of the twenty world areas: `market`, `home`, `transport`, ... */
  readonly kind: string;
  /** The data the venue's own module reads, by id. */
  readonly ref: string;
}

/**
 * Where someone appears when they enter a place, and which way they look.
 *
 * In the place's own local metres, with `facing` in radians about Y so it
 * drops straight into `MoverState` with no conversion. Required on an `open`
 * place and meaningless on a `listed` one: this is the single field that
 * makes "walk out of the door and you are on the street" a data question
 * rather than a coordinate somebody typed into a component.
 */
export interface ArrivalPoint {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

export interface PlaceDef {
  readonly id: PlaceId;
  /** Player-facing. Two or three words. */
  readonly name: string;
  /** What happens there. Twelve words or fewer. */
  readonly line: string;
  /** Centre, in metres, in the parent's own space. Y is up. */
  readonly position: Vec3;
  readonly size: Footprint;
  /** Where a raccoon arrives, in this place's own metres. */
  readonly arrival: ArrivalPoint;
  readonly status: PlaceStatus;
  readonly venue?: VenueRef;
  /** Districts carry their description here; everything else leaves it out. */
  readonly districtRef?: string;
}

export interface PlaceNode extends PlaceDef {
  readonly kind: PlaceKind;
  readonly parent: PlaceId | null;
  readonly children: readonly PlaceId[];
}

export interface WorldGraph {
  readonly nodes: ReadonlyMap<PlaceId, PlaceNode>;
  readonly roots: readonly PlaceId[];
}

/**
 * Builds the graph, checking as it goes that the data is a tree: every place
 * with a parent has that parent in the list, and no place is declared twice.
 * A broken world is a thrown error at startup, not a missing building later.
 */
export function buildWorldGraph(places: readonly PlaceDef[]): WorldGraph {
  const children = new Map<PlaceId, PlaceId[]>();
  const seen = new Set<PlaceId>();

  for (const place of places) {
    if (seen.has(place.id)) throw new Error(`Place declared twice: ${place.id}`);
    seen.add(place.id);
  }

  for (const place of places) {
    const parent = parentOf(place.id);
    if (parent === null) continue;
    if (!seen.has(parent)) throw new Error(`Place ${place.id} has no parent ${parent}`);
    const list = children.get(parent);
    if (list === undefined) children.set(parent, [place.id]);
    else list.push(place.id);
  }

  const nodes = new Map<PlaceId, PlaceNode>();
  const roots: PlaceId[] = [];
  for (const place of places) {
    const kind = kindAtDepth(depthOf(place.id));
    if (kind === null) throw new Error(`Place is too deep: ${place.id}`);
    const parent = parentOf(place.id);
    nodes.set(place.id, {
      ...place,
      kind,
      parent,
      children: children.get(place.id) ?? [],
    });
    if (parent === null) roots.push(place.id);
  }

  return { nodes, roots };
}

/**
 * The arrival point of a place, in the same metres `worldPosition` returns,
 * so a caller that is placing a raccoon in a district does not have to know
 * whether the target is a building or a flat.
 */
export function arrivalPosition(graph: WorldGraph, id: PlaceId): Vec3 & { facing: number } {
  const node = graph.nodes.get(id);
  const base = worldPosition(graph, id);
  if (node === undefined) return { ...base, facing: 0 };
  return {
    x: base.x + node.arrival.x,
    y: base.y,
    z: base.z + node.arrival.z,
    facing: node.arrival.facing,
  };
}

/**
 * The same place, with its id as a plain string.
 *
 * World data lives in `packages/content`, which cannot import this package —
 * that would be a cycle, since this one reads the simulation's RNG and the
 * simulation reads content. So data declares its ids as strings and this is
 * the door they come through: every id is validated on the way in, and a
 * typo is an error at startup rather than a missing building later.
 */
export interface RawPlaceDef {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly position: Vec3;
  readonly size: Footprint;
  readonly arrival: ArrivalPoint;
  readonly status: PlaceStatus;
  readonly venue?: VenueRef;
  readonly districtRef?: string;
}

export function worldGraphFrom(raw: readonly RawPlaceDef[]): WorldGraph {
  return buildWorldGraph(raw.map((place) => ({ ...place, id: placeId(...place.id.split('/')) })));
}

export function placeOf(graph: WorldGraph, id: PlaceId): PlaceNode | null {
  return graph.nodes.get(id) ?? null;
}

/** Every place inside this one, at any depth, in declaration order. */
export function descendantsOf(graph: WorldGraph, id: PlaceId): readonly PlaceNode[] {
  const found: PlaceNode[] = [];
  for (const node of graph.nodes.values()) {
    if (node.id !== id && contains(id, node.id)) found.push(node);
  }
  return found;
}

export function childrenOf(graph: WorldGraph, id: PlaceId): readonly PlaceNode[] {
  const node = graph.nodes.get(id);
  if (node === undefined) return [];
  const out: PlaceNode[] = [];
  for (const child of node.children) {
    const found = graph.nodes.get(child);
    if (found !== undefined) out.push(found);
  }
  return out;
}

/** Places of one kind inside another place: every unit in a building, say. */
export function placesOfKind(
  graph: WorldGraph,
  within: PlaceId,
  kind: PlaceKind,
): readonly PlaceNode[] {
  return descendantsOf(graph, within).filter((node) => node.kind === kind);
}

/**
 * Where a place stands in its city, in metres.
 *
 * Positions are declared relative to the parent so a building can be moved by
 * moving its block. This sums the chain from the city down, which is what the
 * renderer, the map and the travel distance all need.
 */
export function worldPosition(graph: WorldGraph, id: PlaceId): Vec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const step of ancestryOf(id)) {
    const node = graph.nodes.get(step);
    if (node === undefined) continue;
    if (node.kind === 'country') continue;
    x += node.position.x;
    y += node.position.y;
    z += node.position.z;
  }
  return { x, y, z };
}

/** Straight-line metres between two places that share a city. */
export function distanceBetween(graph: WorldGraph, from: PlaceId, to: PlaceId): number {
  const a = worldPosition(graph, from);
  const b = worldPosition(graph, to);
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * The route between two places as a list of places to pass through: out of
 * the flat, down the floors, out of the building, across the district, in
 * again. It is the ancestry of each side meeting at what they share, which
 * is both the correct answer and a cheap one.
 */
export function routeBetween(graph: WorldGraph, from: PlaceId, to: PlaceId): readonly PlaceId[] {
  if (from === to) return [from];
  const up = ancestryOf(from).slice().reverse();
  const down = ancestryOf(to);
  const shared = down.filter((step) => up.includes(step)).pop() ?? null;
  if (shared === null) return [];
  const climb = up.slice(0, up.indexOf(shared) + 1);
  const descend = down.slice(down.indexOf(shared) + 1);
  // Only places the world actually declares: an address may name a level
  // that has no node yet, and a route through a place that does not exist
  // is a route the player cannot walk.
  return [...climb, ...descend].filter((step) => graph.nodes.has(step));
}
