/**
 * Where the Go sheet can take you: read off the place graph, never typed.
 *
 * A destination is an open place the travel layer can actually put a raccoon
 * down in — home, the street, the square and every open building on it —
 * with the cheapest way there priced against the purse. Rooms, floors and
 * blocks are not destinations: you walk between those, you do not travel.
 */

import { SQUARE_PLACE } from '@roomate/content';
import { ancestryOf, type PlaceKind } from '@roomate/world';
import { asPlaceId } from '../../map/mapSource.ts';
import { cheapestWay, reachable, type TravelChoice } from '../../map/travelWorld.ts';
import { WORLD } from '../../world/place/arrive.ts';

/** The kinds of place a player travels to, rather than walks into. */
const TRAVEL_KINDS: ReadonlySet<PlaceKind> = new Set(['district', 'building']);

export type GoKind = 'home' | 'street' | 'square' | 'building';

export interface GoPlace {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly kind: GoKind;
  /** The way the player would most likely take, with its price. */
  readonly way: TravelChoice;
}

const ORDER: Readonly<Record<GoKind, number>> = { home: 0, street: 1, square: 2, building: 3 };

function kindOf(id: string, kind: PlaceKind, venue: string | undefined): GoKind | null {
  if (venue === 'home') return 'home';
  if (id === SQUARE_PLACE) return 'square';
  if (!TRAVEL_KINDS.has(kind)) return null;
  return kind === 'district' ? 'street' : 'building';
}

/**
 * Every place one tap can take you from `from`, home first, then the street,
 * the square and the buildings by name. The place you are in, and the home
 * you are already inside, are left out.
 */
export function goPlaces(from: string, balanceMinor: number): readonly GoPlace[] {
  const at = asPlaceId(from);
  const inside = new Set<string>(at === null ? [] : ancestryOf(at));
  const out: GoPlace[] = [];
  for (const node of WORLD.nodes.values()) {
    const kind = kindOf(node.id, node.kind, node.venue?.kind);
    if (kind === null || node.id === from) continue;
    // Already in it: the street from a shop on it is a way out, home is not.
    if (inside.has(node.id) && kind !== 'street') continue;
    if (!reachable(node.id)) continue;
    const way = cheapestWay(from, node.id, balanceMinor);
    if (way === null) continue;
    out.push({ id: node.id, name: node.name, line: node.line, kind, way });
  }
  return out.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.name.localeCompare(b.name));
}
