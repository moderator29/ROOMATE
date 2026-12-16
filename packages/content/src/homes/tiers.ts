/**
 * Homes by price tier: what each tier of home is, what it costs, and the
 * five showcase homes that prove the standard before the world grows.
 *
 * `docs/design/HOMES.md` is the design; this is its data. The thirteen home
 * classes Lane 7 ruled (a room, a studio … the gated house) stay the
 * classes. A tier is how a player shops for one: six price bands, each
 * naming the classes that sit in it, its typical size and its money, in
 * minor units through `coins`, the way every price in the game is written.
 */

import { coins } from '../money.js';

/** The six tiers the founder's brief names, cheapest first. */
export type HomeTierId =
  'studio' | 'shared-flat' | 'family-house' | 'duplex' | 'luxury-villa' | 'penthouse';

/** The ruled home classes (`HOMES.md` §4) a tier is made of. */
export type HomeClassId =
  | 'room'
  | 'studio'
  | 'flat-1'
  | 'flat-2'
  | 'shared-house'
  | 'starter'
  | 'family'
  | 'older'
  | 'bungalow'
  | 'duplex'
  | 'duplex-pool'
  | 'penthouse'
  | 'gated';

export type Tenure = 'rent' | 'own';

export interface HomeTier {
  readonly id: HomeTierId;
  readonly name: string;
  readonly classes: readonly HomeClassId[];
  /** Floor area, square metres, smallest and largest of the tier. */
  readonly areaM2: readonly [number, number];
  readonly bedrooms: readonly [number, number];
  readonly tenure: Tenure;
  /** Rent a week, or the upkeep a week of an owned home, in minor units. */
  readonly weeklyMinor: number;
  /** What it sells for, in minor units; null where the tier is only rented. */
  readonly priceMinor: number | null;
}

/**
 * The ladder. Weekly figures keep `HOMES.md` §4's numbers (Flat 3B's 1200 is
 * the shared flat), so the economy the household already runs is the middle
 * of the ladder rather than a new scale beside it.
 */
export const HOME_TIERS: readonly HomeTier[] = [
  {
    id: 'studio',
    name: 'Studio',
    classes: ['room', 'studio', 'flat-1'],
    areaM2: [18, 42],
    bedrooms: [0, 1],
    tenure: 'rent',
    weeklyMinor: coins(600),
    priceMinor: null,
  },
  {
    id: 'shared-flat',
    name: 'Shared flat',
    classes: ['flat-2', 'shared-house'],
    areaM2: [60, 110],
    bedrooms: [2, 4],
    tenure: 'rent',
    weeklyMinor: coins(1200),
    priceMinor: null,
  },
  {
    id: 'family-house',
    name: 'Family house',
    classes: ['starter', 'family', 'older', 'bungalow'],
    areaM2: [90, 160],
    bedrooms: [2, 4],
    tenure: 'rent',
    weeklyMinor: coins(1400),
    /* A rental has no sale price: only an owned tier carries one (wave 30). */
    priceMinor: null,
  },
  {
    id: 'duplex',
    name: 'Duplex',
    classes: ['duplex'],
    areaM2: [150, 210],
    bedrooms: [3, 3],
    tenure: 'own',
    weeklyMinor: coins(750),
    priceMinor: coins(320_000),
  },
  {
    id: 'luxury-villa',
    name: 'Luxury villa',
    classes: ['duplex-pool', 'gated'],
    areaM2: [280, 420],
    bedrooms: [4, 5],
    tenure: 'own',
    weeklyMinor: coins(1100),
    priceMinor: coins(750_000),
  },
  {
    id: 'penthouse',
    name: 'Penthouse',
    classes: ['penthouse'],
    areaM2: [220, 300],
    bedrooms: [3, 3],
    tenure: 'rent',
    weeklyMinor: coins(3000),
    priceMinor: null,
  },
];

export function homeTier(id: HomeTierId): HomeTier {
  const found = HOME_TIERS.find((tier) => tier.id === id);
  if (found === undefined) throw new Error(`No home tier ${id}`);
  return found;
}

/** The five showcase settings of `docs/LANES.md`, "The residential showcase, first". */
export type ShowcaseId =
  'bungalow' | 'duplex-estate' | 'luxury-compound' | 'high-rise' | 'penthouse';

export interface ShowcaseHome {
  readonly id: ShowcaseId;
  /** The neighbourhood, from `docs/design/STREETS.md`. */
  readonly district: string;
  readonly tier: HomeTierId;
  /** The interior it opens onto, by `InteriorDef.id`; null until built. */
  readonly interiorId: string | null;
}

export const SHOWCASE: readonly ShowcaseHome[] = [
  { id: 'high-rise', district: 'Tower Quay', tier: 'studio', interiorId: 'tern-house-12a' },
  { id: 'penthouse', district: 'Tower Quay', tier: 'penthouse', interiorId: null },
  { id: 'bungalow', district: 'Larkhill', tier: 'family-house', interiorId: 'glasshouse' },
  {
    id: 'duplex-estate',
    district: 'Larkhill',
    tier: 'duplex',
    interiorId: 'larkhill-duplex-ground',
  },
  { id: 'luxury-compound', district: 'Hillcrest', tier: 'luxury-villa', interiorId: null },
];

/** The shared flat every new player starts in. */
const STARTING_HOME_ID = 'flat-3b';

/**
 * The tier a home (by interior id) is let or owned at. Flat 3B is the shared
 * flat; a showcase interior is its showcase's tier; anything else is a
 * shared flat until it is given a tier, so no home is ever rent-free.
 */
export function tierForHome(homeId: string): HomeTierId {
  if (homeId === STARTING_HOME_ID) return 'shared-flat';
  return SHOWCASE.find((home) => home.interiorId === homeId)?.tier ?? 'shared-flat';
}

/** The weekly rent (or an owned home's upkeep) the household pays there. */
export function weeklyRentForHome(homeId: string): number {
  return homeTier(tierForHome(homeId)).weeklyMinor;
}
