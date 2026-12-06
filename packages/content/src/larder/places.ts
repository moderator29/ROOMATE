/**
 * Where food lives once it is home: the Shelf and the Chiller.
 *
 * Two places, both small on purpose. A flat with unlimited storage turns
 * shopping into one trip and never asks the player anything again; a shelf
 * that holds fourteen things and a chiller that holds ten makes every
 * market run a decision about what matters this week.
 *
 * The rules that read these live in `packages/sim/src/larder`. Nothing here
 * knows how a day is stepped or how a thing goes off.
 */

/** The two places in the flat's kitchen that hold food. */
export type LarderPlaceId = 'shelf' | 'chiller';

export const LARDER_PLACE_IDS: readonly LarderPlaceId[] = ['shelf', 'chiller'];

export interface LarderPlaceDef {
  readonly id: LarderPlaceId;
  /** Player-facing, two words. It sits on a tab. */
  readonly name: string;
  /** What it is, in twelve words or fewer. */
  readonly line: string;
  /** The flat object it is drawn as, so the screen can point at the right prop. */
  readonly objectId: string;
  /** How many things fit. A stack of four portions is four things. */
  readonly slots: number;
  /**
   * How much longer food keeps here. The shelf is the baseline; the chiller
   * buys roughly three times the life, which is the whole reason to fight
   * over the cold space.
   */
  readonly keepFactor: number;
}

export const LARDER_PLACES: readonly LarderPlaceDef[] = [
  {
    id: 'shelf',
    name: 'Shelf',
    line: 'Dry things, tins, and whatever else fits.',
    objectId: 'cupboard',
    slots: 14,
    keepFactor: 1,
  },
  {
    id: 'chiller',
    name: 'Chiller',
    line: 'Cold, and always smaller than you need.',
    objectId: 'fridge',
    slots: 10,
    keepFactor: 3,
  },
];

export function larderPlace(id: LarderPlaceId): LarderPlaceDef {
  const found = LARDER_PLACES.find((place) => place.id === id);
  /*
   * Safe: `LarderPlaceId` is a closed union and both members are in the list
   * above, which `larderPlacesCoverTheUnion` in the content test holds true.
   */
  return found ?? LARDER_PLACES[0]!;
}

/** The appliances food is cooked at. Both are real objects in Flat 3B. */
export type ApplianceId = 'cooker' | 'counter';

export interface ApplianceDef {
  readonly id: ApplianceId;
  readonly name: string;
  /** The flat object the raccoon has to be standing at. */
  readonly objectId: string;
  /** Whether it can heat anything. A cold counter cannot. */
  readonly heats: boolean;
  /** How far from the object counts as being at it, in metres. */
  readonly reach: number;
}

export const APPLIANCES: readonly ApplianceDef[] = [
  { id: 'cooker', name: 'Cooker', objectId: 'cooker', heats: true, reach: 1.4 },
  { id: 'counter', name: 'Counter', objectId: 'counter', heats: false, reach: 1.4 },
];

export function appliance(id: ApplianceId): ApplianceDef {
  const found = APPLIANCES.find((entry) => entry.id === id);
  /* Safe: closed union, both members listed, held by the content test. */
  return found ?? APPLIANCES[0]!;
}
