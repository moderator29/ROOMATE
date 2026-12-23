/**
 * Where the Go sheet can take you: read off the destination registry, with
 * the same ways and prices the map offers (`map/ways.ts`), never typed and
 * never priced twice.
 *
 * A destination is an open place the travel layer can actually put a raccoon
 * down in: home, the street, the square and every open building on it. Each
 * row carries the practical way there, which is what one tap takes.
 */

import {
  CORNER_SHOP,
  GO_ORDER,
  HOME_UNIT,
  ODD_JOBS,
  SEED_DISTRICT,
  SHIFTS,
  SQUARE_PLACE,
  THE_GREEN,
} from '@roomate/content';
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
  /** What he would go there for now, when that is why it stands so high. */
  readonly why: GoNeed | null;
}

/** What may put a place at the top of the list. */
export type GoNeed = 'food' | 'work';

function kindOf(id: string, purpose: string, kind: string): GoKind | null {
  if (purpose === 'home') return 'home';
  if (id === SQUARE_PLACE || id === THE_GREEN) return 'square';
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
  /** How well fed he is, 0 to 100. Left out, he is not hungry. */
  readonly hunger?: number;
}

/** Whether there is anything to eat there; the corner shop is a shop that sells it. */
function feeds(id: string, purpose: string): boolean {
  return purpose === 'food' || id === CORNER_SHOP;
}

/** Whether somebody there pays for work he could start this hour. */
function pays(id: string, hour: number): boolean {
  return (
    ODD_JOBS.some((job) => job.placeId === id) ||
    SHIFTS.some(
      (shift) => shift.placeId === id && hour >= shift.opensHour && hour < shift.closesHour,
    )
  );
}

/**
 * Every place one tap can take you from here. Your own home leads when you
 * are out; then what you need, food when hungry and work when poor; then
 * what is free to walk to, nearest first; then what costs a fare. Other
 * people's homes are last. The place you are in, and the home you are
 * already inside, are left out.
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
    out.push({ id: record.id, name: record.name, line: record.line, kind, way, why: null });
  }
  const near = (a: GoPlace, b: GoPlace): number =>
    a.way.fareMinor - b.way.fareMinor ||
    a.way.minutes - b.way.minutes ||
    a.name.localeCompare(b.name);
  const nearest = [...out].sort(near);
  const raised = new Map<string, GoNeed>();
  const raise = (need: GoNeed, serves: (place: GoPlace) => boolean): void => {
    for (const place of nearest.filter(serves).slice(0, GO_ORDER.raised)) {
      if (!raised.has(place.id)) raised.set(place.id, need);
    }
  };
  if ((from.hunger ?? 100) < GO_ORDER.hungryBelow) {
    raise('food', ({ id }) => feeds(id, REGISTRY.byId.get(id)?.purpose ?? ''));
  }
  if (from.balanceMinor < GO_ORDER.poorBelowMinor) {
    raise('work', ({ id }) => pays(id, Math.floor(from.minuteOfDay / 60)));
  }
  const rank = (place: GoPlace): number => {
    if (place.id === HOME_UNIT) return 0;
    const why = raised.get(place.id);
    if (why !== undefined) return why === 'food' ? 1 : 2;
    return place.kind === 'home' ? 4 : 3;
  };
  return nearest
    .sort((a, b) => rank(a) - rank(b))
    .map((place) => ({ ...place, why: raised.get(place.id) ?? null }));
}
