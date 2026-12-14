/**
 * Reading the seed place tree without the world graph.
 *
 * `@roomate/world` builds the full graph, but it depends on this package, so
 * navigation reads the same `SEED_PLACES` shape directly: an id's depth is
 * its kind, its ancestors are its leading segments, and its city
 * point is the sum of the positions down the chain (the country's own
 * position is never added, the same rule as `worldPosition`). A test in
 * `packages/world` checks the two readings agree place by place.
 */

export const NAV_PLACE_KINDS = [
  'country',
  'city',
  'district',
  'block',
  'building',
  'floor',
  'unit',
  'room',
] as const;

export type NavPlaceKind = (typeof NAV_PLACE_KINDS)[number];

/** A point in city metres: x east, z south, Market Row's origin at 0, 0. */
export interface CityPoint {
  readonly x: number;
  readonly z: number;
}

/** The fields of a seed place navigation reads. `SeedPlace` satisfies it. */
export interface NavPlace {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly position: { readonly x: number; readonly y: number; readonly z: number };
  readonly size: { readonly width: number; readonly depth: number };
  readonly status: 'open' | 'closed' | 'listed';
  readonly venue?: { readonly kind: string; readonly ref: string };
}

export function kindOfId(id: string): NavPlaceKind | null {
  return NAV_PLACE_KINDS[id.split('/').length - 1] ?? null;
}

/** The id itself and every id above it, outermost first. */
export function chainOf(id: string): readonly string[] {
  const parts = id.split('/');
  return parts.map((_, index) => parts.slice(0, index + 1).join('/'));
}

/** The nearest id at or above this one of the given kind. */
export function ancestorOfKind(id: string, kind: NavPlaceKind): string | null {
  const depth = NAV_PLACE_KINDS.indexOf(kind) + 1;
  const parts = id.split('/');
  return parts.length >= depth ? parts.slice(0, depth).join('/') : null;
}

export type PlaceBook = ReadonlyMap<string, NavPlace>;

export function placeBook(places: readonly NavPlace[]): PlaceBook {
  return new Map(places.map((place) => [place.id, place]));
}

/** Where a place's centre stands in its city, in metres. */
export function cityPointOf(book: PlaceBook, id: string): CityPoint {
  let x = 0;
  let z = 0;
  for (const step of chainOf(id)) {
    if (kindOfId(step) === 'country') continue;
    const place = book.get(step);
    if (place === undefined) continue;
    x += place.position.x;
    z += place.position.z;
  }
  return { x, z };
}
