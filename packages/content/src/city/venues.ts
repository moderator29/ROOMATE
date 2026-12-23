/**
 * The places that sell things, and what each one carries.
 *
 * A venue is data. It declares which shelves of the one catalogue it stocks,
 * how deep, which end of the price list it buys from, what it does to a
 * price, when the door is open and who is behind the counter. It never keeps
 * an item list of its own, so a thing cannot exist in a shop and not in a
 * save file — which is the rule the whole retail layer is built to hold.
 *
 * The tuning lives here and nowhere else, as CLAUDE.md §8 requires:
 * multipliers, depths, hours and carry limits are numbers in this file, and
 * `packages/world/src/venue.ts` reads them without owning them.
 *
 * **Why the market is worth the walk.** The market is the furthest and the
 * cheapest; the corner shop is next door and dearest; the grocer sits in
 * between on both. The shelf rules guarantee the overlap that makes that
 * comparable: the cheapest lines of a category are carried by the market,
 * the grocer and the corner shop alike, so the same tin has three prices and
 * the player can see all three before deciding whose legs to use.
 *
 * Nothing here names a country, a dish, a brand or a real shop. Every name
 * is ours and reads the same everywhere.
 */

import {
  catalogueItem,
  itemsInCategory,
  type CatalogueCategory,
  type CatalogueItem,
} from '../catalogue/index.js';
import { buyable } from '../buyables.js';
import { forSale } from '../missingWearables.js';
import { INDEPENDENT_BRANDS } from '../brands/independents.js';
import { KEEPERS, type KeeperDef } from './keepers.js';
import {
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  GROCER,
  HARDWARE_STALL,
  MARKET_BUILDING,
  SHOWROOM,
} from './places.js';

export type VenueKind = 'stall' | 'shop' | 'grocer' | 'showroom' | 'market' | 'dealer';

/** Which end of a price-sorted shelf a venue buys from. */
export type ShelfEnd = 'cheap' | 'dear' | 'spread';

export interface ShelfRule {
  readonly category: CatalogueCategory;
  /** How many lines of that category the venue carries. */
  readonly depth: number;
  readonly end: ShelfEnd;
}

export interface OpeningHours {
  /** Minutes since midnight on the sim clock. */
  readonly opens: number;
  readonly closes: number;
}

export interface VenueDef {
  readonly id: string;
  /** The brand bible entry this venue trades as; its name, line and hours are read from it. */
  readonly brandId: string;
  readonly name: string;
  /** Twelve words or fewer. Never filler. */
  readonly line: string;
  readonly kind: VenueKind;
  /** The place id it trades at. */
  readonly place: string;
  readonly shelves: readonly ShelfRule[];
  /** Lines the venue always carries, whatever the shelf rules pick. */
  readonly staples?: readonly string[];
  /** What the keeper says of the shelves that are empty: one line, twelve words or fewer. */
  readonly bare?: string;
  readonly priceMultiplier: number;
  readonly hours: OpeningHours;
  readonly carryLimit: number;
  readonly keeper: KeeperDef;
  /** Where a raccoon stands to be served, in the venue's own local metres. */
  readonly stand: { readonly x: number; readonly z: number; readonly facing: number };
  /** Serves through its own shopfront, the keeper in the doorway. Without it, off a cart against the wall. */
  readonly hatch?: true;
}

/** Facing out of the counter, towards the raccoon being served. */
const FACING_STREET = Math.PI;

/**
 * What a venue reads from the brand bible: the brand, its name, its line
 * and its opening hours. A venue naming a brand the bible lacks is a build
 * error at load, not a silent default.
 */
function fromBible(brandId: string): Pick<VenueDef, 'brandId' | 'name' | 'line' | 'hours'> {
  const brand = INDEPENDENT_BRANDS.find((entry) => entry.id === brandId);
  if (brand === undefined) throw new Error(`No brand ${brandId} in the bible.`);
  return { brandId, name: brand.name, line: brand.tagline, hours: brand.hours };
}

export const VENUES: readonly VenueDef[] = [
  {
    id: 'market-stalls',
    ...fromBible('market-hall'),
    kind: 'market',
    place: MARKET_BUILDING,
    /*
     * The deepest food shelves in the game, and the only place that carries
     * the whole produce range. That depth plus the multiplier is the walk's
     * whole reward: more choice and a lower price, for a longer walk and a
     * door that shuts at four.
     */
    shelves: [
      { category: 'produce', depth: 26, end: 'spread' },
      { category: 'pantry', depth: 20, end: 'cheap' },
      { category: 'readymade', depth: 12, end: 'cheap' },
      { category: 'drink', depth: 8, end: 'cheap' },
    ],
    /*
     * Milk, eggs, cheese and butter, because a market without them is not a
     * market. The twenty cheapest pantry lines happen to miss all but the
     * milk, and the kitchen's simplest recipes need every one of them — a
     * pot of food should be one stop, next to the vegetables, not a tour of
     * the district.
     */
    staples: ['fresh-milk', 'eggs-dozen', 'block-cheese', 'butter-block'],
    priceMultiplier: 0.72,
    carryLimit: 8,
    keeper: KEEPERS.pell,
    stand: { x: 0, z: 6.5, facing: FACING_STREET },
  },

  {
    id: 'corner-shop',
    hatch: true,
    ...fromBible('the-late-shelf'),
    kind: 'shop',
    place: CORNER_SHOP,
    /* Breakfast at the front, then the cheapest of a few shelves: what you run out of at eleven. */
    staples: ['breakfast-cereal', 'eggs-dozen', 'fresh-milk'],
    shelves: [
      { category: 'pantry', depth: 8, end: 'cheap' },
      { category: 'drink', depth: 8, end: 'cheap' },
      { category: 'readymade', depth: 6, end: 'cheap' },
      { category: 'cleaning', depth: 5, end: 'cheap' },
      { category: 'stationery', depth: 4, end: 'cheap' },
    ],
    priceMultiplier: 1.28,
    carryLimit: 6,
    keeper: KEEPERS.mirek,
    stand: { x: 4, z: 6.4, facing: FACING_STREET },
  },

  {
    id: 'grocer',
    ...fromBible('the-green-crate'),
    kind: 'grocer',
    place: GROCER,
    shelves: [
      { category: 'produce', depth: 18, end: 'spread' },
      { category: 'pantry', depth: 14, end: 'spread' },
      { category: 'drink', depth: 10, end: 'spread' },
      { category: 'readymade', depth: 8, end: 'spread' },
    ],
    /* The same four, and the oil: a grocer is where you go when the market
     * has packed up at four and you still have a pan out. */
    staples: ['fresh-milk', 'eggs-dozen', 'block-cheese', 'butter-block', 'cooking-oil'],
    priceMultiplier: 0.94,
    carryLimit: 10,
    keeper: KEEPERS.orla,
    stand: { x: 9.4, z: 2.6, facing: Math.PI / 2 },
  },

  {
    id: 'clothing-stall',
    hatch: true,
    ...fromBible('second-thread'),
    kind: 'stall',
    place: CLOTHING_STALL,
    shelves: [
      { category: 'clothing', depth: 16, end: 'cheap' },
      { category: 'footwear', depth: 8, end: 'cheap' },
      /* Until tops and trousers are drawn on the raccoon they are not sold
         (DECISIONS, 15 December), so the stall carries every drawn hat and
         accessory; the clothing rail refills as each garment is skinned. */
      { category: 'headwear', depth: 12, end: 'cheap' },
      { category: 'accessory', depth: 12, end: 'cheap' },
    ],
    /*
     * The bags and the frames, always on the stall.
     *
     * Every accessory shelf in the city takes the cheap end, and the cheap
     * end of that drawer is gloves, beads and a bracelet — so a backpack, a
     * shoulder bag and any pair of glasses dearer than a hundred were in the
     * catalogue, modelled, wearable, and sold by nobody. A raccoon could own
     * one only by being given it. Tam keeps them on the front of the stall.
     */
    staples: [
      'backpack-day',
      'shoulder-bag',
      'round-glasses',
      'dark-sunglasses',
      /* What cloth is to be had while no garment is passed for sale, and the machine that made it. */
      'throw-blanket',
      'wool-blanket',
      'cushion-pair',
      'curtains-pair',
      'pillow-cases',
      'tea-towels',
      'clothes-pegs',
      'sewing-machine',
      'folding-bag',
      'duffel-bag',
      'duvet-cover',
      'sleep-mask',
      'towel-set',
      'iron-steam',
      'ironing-board',
      'hair-ties',
    ],
    bare: 'Every coat is at the mender. So is the mender.',
    priceMultiplier: 0.86,
    /*
     * A half day (Second Thread's hours in the bible), and it is the lesson
     * the street teaches first: hours are real. Tam sets up at eight and is
     * packed away by one, so a raccoon
     * who strolls down in the afternoon finds a shut stall with the hour on
     * it, learns something, and comes back earlier.
     */
    carryLimit: 6,
    keeper: KEEPERS.tam,
    stand: { x: 4.5, z: 5.6, facing: FACING_STREET },
  },

  {
    id: 'hardware-stall',
    ...fromBible('nail-and-bucket'),
    kind: 'stall',
    place: HARDWARE_STALL,
    shelves: [
      { category: 'tools', depth: 14, end: 'spread' },
      { category: 'cleaning', depth: 10, end: 'cheap' },
      { category: 'tech', depth: 8, end: 'cheap' },
      { category: 'oddment', depth: 5, end: 'cheap' },
    ],
    /* What is on the sign, and what goes with it. */
    staples: [
      'nails-box',
      'mop-and-bucket',
      'claw-hammer',
      'tape-measure',
      'power-drill',
      'step-ladder',
    ],
    priceMultiplier: 0.97,
    carryLimit: 6,
    keeper: KEEPERS.bruno,
    stand: { x: 4.5, z: 5.6, facing: FACING_STREET },
  },

  {
    id: 'homeware-showroom',
    ...fromBible('the-long-room'),
    kind: 'showroom',
    place: SHOWROOM,
    /*
     * The dear end on purpose. The showroom is where the saved-for things
     * are, so it carries what no stall would: the sofas and the good pans,
     * at a price that is a decision rather than a purchase.
     */
    shelves: [
      { category: 'furniture', depth: 18, end: 'dear' },
      { category: 'homeware', depth: 16, end: 'spread' },
      { category: 'kitchen', depth: 12, end: 'spread' },
      { category: 'bedding', depth: 8, end: 'dear' },
      { category: 'plants', depth: 8, end: 'spread' },
    ],
    priceMultiplier: 1.14,
    carryLimit: 4,
    keeper: KEEPERS.noor,
    stand: { x: 10, z: 8.4, facing: FACING_STREET },
  },

  {
    /*
     * The forecourt. The one venue that sells nothing off a shelf: a
     * vehicle has an ownership record and a place at the kerb rather than
     * a line in a bag, so its catalogue is `VEHICLE_KINDS` and its purchase
     * path is `buyVehicle` in `packages/sim`, not `buyAtVenue`. It is a
     * venue all the same, because everything else about it is one — a
     * door on the Row, a keeper, hours, and a spot to stand at.
     */
    id: 'market-row-dealer',
    ...fromBible('the-short-lease'),
    kind: 'dealer',
    place: DEALER,
    shelves: [],
    priceMultiplier: 1,
    carryLimit: 1,
    keeper: KEEPERS.dace,
    stand: { x: 8, z: 8.4, facing: FACING_STREET },
  },
];

const BY_ID = new Map(VENUES.map((venue) => [venue.id, venue]));
const BY_PLACE = new Map(VENUES.map((venue) => [venue.place, venue]));

export function venueById(id: string): VenueDef | undefined {
  return BY_ID.get(id);
}

/** The venue trading at a place, for the scene and the portal prompt. */
export function venueAt(place: string): VenueDef | undefined {
  return BY_PLACE.get(place);
}

/**
 * One shelf, resolved out of the catalogue.
 *
 * Sorted by price and then by id, so the choice is the same on every device
 * and in every test without a seed or a random: `cheap` takes the front of
 * that list, `dear` the back, and `spread` walks it evenly end to end. That
 * even walk is what guarantees the overlap price comparison needs — a spread
 * shelf always carries the cheapest line and the dearest, so a grocer and a
 * market stall share their staples without either being told to.
 */
export function shelfStock(rule: ShelfRule): readonly CatalogueItem[] {
  const all = itemsInCategory(rule.category)
    .filter((item) => forSale(item.id))
    .sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
  const depth = Math.max(0, Math.min(Math.floor(rule.depth), all.length));
  if (depth === 0) return [];
  if (rule.end === 'cheap') return all.slice(0, depth);
  if (rule.end === 'dear') return all.slice(all.length - depth);
  if (depth === 1) return all.slice(0, 1);

  const picked: CatalogueItem[] = [];
  for (let i = 0; i < depth; i += 1) {
    const index = Math.round((i * (all.length - 1)) / (depth - 1));
    const entry = all[index];
    if (entry !== undefined && !picked.includes(entry)) picked.push(entry);
  }
  return picked;
}

/**
 * Everything this venue has on its shelves, in shelf order.
 *
 * The staples come first, so what a player came in for is the first thing on
 * the counter, and a line already picked by a shelf rule is not offered
 * twice. An id that names nothing in the catalogue is dropped rather than
 * invented — `venues.test.ts` fails on one, so it cannot reach a player.
 */
export function venueStock(venue: VenueDef): readonly CatalogueItem[] {
  const staples = (venue.staples ?? [])
    .filter(forSale)
    .map((id) => catalogueItem(id))
    .filter((item): item is CatalogueItem => item !== undefined);
  const shelved = venue.shelves.flatMap((shelf) => shelfStock(shelf));
  const seen = new Set(staples.map((item) => item.id));
  return [...staples, ...shelved.filter((item) => !seen.has(item.id))];
}

/** The shelves with something on them, in the order the venue declares them: a tab each, never an empty one. */
export function stockedShelves(venue: VenueDef): readonly CatalogueCategory[] {
  const stocked = new Set(venueStock(venue).map((item) => item.category));
  const declared = venue.shelves.map((shelf) => shelf.category);
  return [...new Set([...declared, ...stocked])].filter((category) => stocked.has(category));
}

/** The keeper's word on the shelves that stand empty, or null when none does. */
export function bareLine(venue: VenueDef): string | null {
  const stocked = new Set<string>(stockedShelves(venue));
  if (venue.shelves.every(({ category }) => stocked.has(category))) return null;
  return venue.bare ?? 'Some of it sold. Some of it walked.';
}

/** The same, reduced to what the pricing rules need: an id and a base price. */
export function venueStockLines(
  venue: VenueDef,
): readonly { readonly id: string; readonly priceMinor: number }[] {
  /*
   * The base price is the one `buyable` gives, which is what the till
   * charges from. A thing on both the corner shop's list and the catalogue
   * (the slippers) had two base prices, so a counter's tag and its receipt
   * could disagree.
   */
  return venueStock(venue).map((item) => ({
    id: item.id,
    priceMinor: buyable(item.id)?.priceMinor ?? item.price,
  }));
}

/** Whether this venue carries that line at all. */
export function venueStocks(venue: VenueDef, itemId: string): boolean {
  return venueStock(venue).some((item) => item.id === itemId);
}

/** `08:00`, two digits, 24 hour: the same shape the flat's clock chip uses. */
export function clockLabel(minuteOfDay: number): string {
  const wrapped = ((minuteOfDay % 1440) + 1440) % 1440;
  const hour = Math.floor(wrapped / 60)
    .toString()
    .padStart(2, '0');
  const minute = Math.floor(wrapped % 60)
    .toString()
    .padStart(2, '0');
  return `${hour}:${minute}`;
}

/**
 * What a shut door says.
 *
 * The world directive is blunt about this: a player who walks across the
 * district to a closed shop has learned something; a player who finds a door
 * with no explanation has found a bug. So a shut venue always answers, and
 * it always answers with the hour.
 */
export function shutLine(venue: VenueDef): string {
  return `Shut. Opens at ${clockLabel(venue.hours.opens)}.`;
}

/** The words a refusal gets. The engine only ever returns the code. */
export const VENUE_REFUSAL = {
  shut: 'Shut for now. The hours are on the door.',
  'not-stocked': 'Not on this counter. Try another shop.',
  'bad-count': 'Pick a number the keeper can count.',
  'hands-full': 'Your arms are full. Take that lot home first.',
  purchase: 'That did not go through.',
} as const;
