/**
 * Where the Go sheet can take you: read off the destination registry, with
 * the same ways and prices the map offers (`map/ways.ts`), never typed and
 * never priced twice.
 *
 * A destination is an open place the travel layer can actually put a raccoon
 * down in: home, the street, the square and every open building on it. Each
 * row carries the practical way there, which is what one tap takes.
 */

import { HOME_UNIT, SEED_DISTRICT, SQUARE_PLACE } from '@roomate/content';
import type { CityPoint } from '@roomate/sim';
import { REGISTRY } from '../../map/registry.ts';
import { reachable } from '../../map/travelWorld.ts';
import { waysTo, type Way } from '../../map/ways.ts';

export type GoKind = 'home' | 'street' | 'square' | 'building';

export interface GoPlace {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly kind: GoKind;
  /** The practical way there, with its real price and minutes. */
  readonly way: Way;
}

const ORDER: Readonly<Record<GoKind, number>> = { home: 0, street: 1, square: 2, building: 3 };

function kindOf(id: string, purpose: string, kind: string): GoKind | null {
  if (purpose === 'home') return 'home';
  if (id === SQUARE_PLACE) return 'square';
  if (id === SEED_DISTRICT) return 'street';
  if (kind === 'building') return 'building';
  return null;
}

export interface GoFrom {
  /** The place the player is in. */
  readonly place: string;
  /** Where they stand, in city metres. */
  readonly point: CityPoint;
  /** Absolute sim minute, and the minute of the day. */
  readonly minute: number;
  readonly minuteOfDay: number;
  readonly balanceMinor: number;
}

/**
 * Every place one tap can take you from here, home first, then the street,
 * the square and the buildings by name. The place you are in, and the home
 * you are already inside, are left out.
 */
export function goPlaces(from: GoFrom): readonly GoPlace[] {
  const out: GoPlace[] = [];
  for (const record of REGISTRY.records) {
    if (record.source !== 'place' || record.stage !== 'open') continue;
    const kind = kindOf(record.id, record.purpose, record.kind);
    if (kind === null || record.id === from.place) continue;
    // Already in it: the street from a shop on it is a way out, home is not.
    if (kind !== 'street' && from.place.startsWith(`${record.id}/`)) continue;
    // The home you are in is not offered; another home (a showcase) still is.
    if (kind === 'home' && from.place.startsWith(record.id)) continue;
    if (!reachable(record.id)) continue;
    const ways = waysTo(record, from.point, from.minute, from.minuteOfDay, from.balanceMinor);
    const way =
      ways.find((candidate) => candidate.recommended) ??
      ways.find((candidate) => candidate.available);
    if (way === undefined) continue;
    out.push({ id: record.id, name: record.name, line: record.line, kind, way });
  }
  /* Your own home leads the homes; the showcase homes follow it by name. */
  const own = (place: GoPlace): number => (place.id === HOME_UNIT ? 0 : 1);
  return out.sort(
    (a, b) => ORDER[a.kind] - ORDER[b.kind] || own(a) - own(b) || a.name.localeCompare(b.name),
  );
}
