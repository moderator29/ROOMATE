/**
 * One address for every place in the game.
 *
 * `world → country → city → district → block → building → floor → unit →
 * room`, written as a slash-separated path. The depth of a segment decides
 * what kind of place it is, so nothing has to be looked up to know whether a
 * string names a city or a kitchen, and a parent is a string operation rather
 * than a graph walk.
 *
 * Nothing in this file knows the name of a real country, city, currency or
 * landmark, and nothing ever may: country packs supply their own ids and the
 * engine never learns which one it is holding.
 */

/** The nine levels, outermost first. Index is depth. */
export const PLACE_KINDS = [
  'country',
  'city',
  'district',
  'block',
  'building',
  'floor',
  'unit',
  'room',
] as const;

export type PlaceKind = (typeof PLACE_KINDS)[number];

/**
 * A full path, e.g. `mainland/riverside/market-row`. A branded string so a
 * room code or a prop id can never be passed where a place is wanted.
 */
export type PlaceId = string & { readonly __brand: 'PlaceId' };

const SEGMENT = /^[a-z0-9][a-z0-9-]*$/;

/** The deepest address the format allows: one segment per kind. */
export const MAX_DEPTH = PLACE_KINDS.length;

/** What a place at this depth is. Depth 0 is a country. */
export function kindAtDepth(depth: number): PlaceKind | null {
  return PLACE_KINDS[depth] ?? null;
}

export function segmentsOf(id: PlaceId): readonly string[] {
  return id.split('/');
}

export function depthOf(id: PlaceId): number {
  return segmentsOf(id).length - 1;
}

export function kindOf(id: PlaceId): PlaceKind | null {
  return kindAtDepth(depthOf(id));
}

/** The last segment: `flat-3b` out of the whole path. */
export function leafOf(id: PlaceId): string {
  const parts = segmentsOf(id);
  return parts[parts.length - 1] ?? '';
}

/** True when every segment is a legal token and the path is not too deep. */
export function isPlaceId(value: string): value is PlaceId {
  if (value.length === 0) return false;
  const parts = value.split('/');
  if (parts.length > MAX_DEPTH) return false;
  return parts.every((part) => SEGMENT.test(part));
}

/**
 * Builds an id from segments, refusing anything that would not round-trip.
 * Throws rather than returning a broken id: a bad address is a programming
 * mistake, and a silently wrong one would key a save file.
 */
export function placeId(...segments: readonly string[]): PlaceId {
  const joined = segments.join('/');
  if (!isPlaceId(joined)) throw new Error(`Not a place id: ${joined}`);
  return joined;
}

/** The place one level out, or null for a country. */
export function parentOf(id: PlaceId): PlaceId | null {
  const cut = id.lastIndexOf('/');
  if (cut < 0) return null;
  return id.slice(0, cut) as PlaceId;
}

/** This place and every parent, outermost first. */
export function ancestryOf(id: PlaceId): readonly PlaceId[] {
  const parts = segmentsOf(id);
  const chain: PlaceId[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    chain.push(parts.slice(0, i + 1).join('/') as PlaceId);
  }
  return chain;
}

/** A child address, one segment deeper. */
export function childOf(id: PlaceId, segment: string): PlaceId {
  return placeId(...segmentsOf(id), segment);
}

/** True when `inner` is `outer` itself or sits somewhere inside it. */
export function contains(outer: PlaceId, inner: PlaceId): boolean {
  return inner === outer || inner.startsWith(`${outer}/`);
}

/** The ancestor of this place at the given kind, if the path reaches it. */
export function ancestorOfKind(id: PlaceId, kind: PlaceKind): PlaceId | null {
  const depth = PLACE_KINDS.indexOf(kind);
  const parts = segmentsOf(id);
  if (depth < 0 || depth >= parts.length) return null;
  return parts.slice(0, depth + 1).join('/') as PlaceId;
}

/**
 * The innermost place that holds both, e.g. two flats in one building give
 * the building. Null when they are not even in the same country.
 */
export function commonAncestor(a: PlaceId, b: PlaceId): PlaceId | null {
  const left = segmentsOf(a);
  const right = segmentsOf(b);
  const shared: string[] = [];
  for (let i = 0; i < Math.min(left.length, right.length); i += 1) {
    const segment = left[i];
    if (segment === undefined || segment !== right[i]) break;
    shared.push(segment);
  }
  if (shared.length === 0) return null;
  return shared.join('/') as PlaceId;
}
