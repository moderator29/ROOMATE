/**
 * What the streets are called: one table for every sign, map and spoken turn.
 *
 * A street is known by three ids in the game. The district generator calls it
 * `street-n0`; the road kit cuts it into pieces at every junction
 * (`<district>-n0-1`, `<district>-out-n0-s`); a kit district's plan names its
 * pieces itself (`quay-street-west`). `streetName` takes any of them.
 *
 * Invented, of no country, and short enough for a 144 px strip
 * (`docs/world/NAMING.md`). A street without a name fails
 * `apps/client/src/map/streetNames.test.ts`.
 */

import { TOWER_QUAY } from '../homes/places.js';
import { SEED_DISTRICT } from './places.js';

export interface StreetNameDef {
  /** The street's own id in its district. */
  readonly id: string;
  /** What the ids of its pieces of road begin with, before the dash. */
  readonly pieces: string;
  readonly name: string;
}

/** The longest name a strip can hold, in letters. */
export const STREET_NAME_MAX = 16;

export const STREET_NAMES: Readonly<Record<string, readonly StreetNameDef[]>> = {
  [SEED_DISTRICT]: [
    /* North to south, west to east. */
    { id: 'street-n0', pieces: 'n0', name: 'Long Way Round' },
    { id: 'street-n1', pieces: 'n1', name: 'Fairlight Lane' },
    /* Between the grocer and the hardware stall, where the bins live. */
    { id: 'street-n2', pieces: 'n2', name: 'Bin Lane' },
    /* Past the dealer's forecourt. */
    { id: 'street-n3', pieces: 'n3', name: 'Deposit Street' },
    /* The last street before Riverside Central. */
    { id: 'street-n4', pieces: 'n4', name: 'Nearly There' },
    /* West to east, north to south. The Overnight's front door is on the first. */
    { id: 'street-e0', pieces: 'e0', name: 'Late Checkout' },
    /* The Mend is on it. */
    { id: 'street-e1', pieces: 'e1', name: 'Plaster Street' },
    /* The parade itself, past Number 14. */
    { id: 'street-e2', pieces: 'e2', name: 'Market Row' },
    { id: 'street-e3', pieces: 'e3', name: 'Arrears Road' },
  ],
  [TOWER_QUAY]: [
    { id: 'quay-street', pieces: 'quay-street', name: 'Quay Street' },
    { id: 'plumb-lane', pieces: 'plumb-lane', name: 'Plumb Lane' },
    { id: 'halyard-street', pieces: 'halyard-street', name: 'Halyard Street' },
  ],
};

/**
 * The name of a street, or null where there is none.
 *
 * `district` is its whole address (`mainland/riverside/tower-quay`); `id` is a
 * `StreetSegment` id or the id of any piece of its `RoadNetwork`.
 */
export function streetName(district: string, id: string): string | null {
  const own = id.startsWith(`${district}-`) ? id.slice(district.length + 1) : id;
  const piece = own.startsWith('out-') ? own.slice('out-'.length) : own;
  const street = (STREET_NAMES[district] ?? []).find(
    (entry) => piece === entry.id || piece.startsWith(`${entry.pieces}-`),
  );
  return street?.name ?? null;
}
