/**
 * Every place's own way in, one file per family so that several people can
 * draw at once. The rules a picture is held to, and who draws what, are in
 * `tools/render/thresholds/README.md`.
 */

import { HOMES_ENTRANCES } from './homes.js';
import { NIGHTS_ENTRANCES } from './nights.js';
import { SHOPS_ENTRANCES } from './shops.js';
import { TRAVEL_ENTRANCES } from './travel.js';
import type { Entrance } from './types.js';

export const ENTRANCES = {
  ...TRAVEL_ENTRANCES,
  ...SHOPS_ENTRANCES,
  ...NIGHTS_ENTRANCES,
  ...HOMES_ENTRANCES,
} as const;

export type EntranceId = keyof typeof ENTRANCES;

const AT: ReadonlyMap<string, EntranceId> = new Map(
  (Object.entries(ENTRANCES) as [EntranceId, Entrance][]).flatMap(([id, { place }]) =>
    place === null ? [] : [[place, id] as const],
  ),
);

/** The way in that was drawn for this place, by its whole address. */
export function entranceAt(place: string): EntranceId | undefined {
  return AT.get(place);
}
