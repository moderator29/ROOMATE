/**
 * A venue: a place that sells things, and the rules that govern it.
 *
 * The market proved the loop. This generalises it, because a city with one
 * shop is a city with one reason to leave the flat. A venue is **data**: it
 * declares which shelves of the one catalogue it carries, how deep, what it
 * does to a price, when its door is open and who stands behind the counter.
 * It never keeps an item list of its own, so a thing cannot exist in a shop
 * and not in a save file.
 *
 * Three rules this module exists to hold:
 *
 * 1. **One catalogue.** A venue resolves its stock out of the global
 *    catalogue. `packages/content` does the resolving, because the catalogue
 *    is content; this module is handed the resolved lines and never learns
 *    what a plantain is.
 * 2. **One purchase path.** Buying anywhere in the world is
 *    `packages/sim/src/items/purchase.ts`. `buyAtVenue` gates on the things a
 *    venue knows — is the door open, is it on the shelf, can you carry it —
 *    and then calls `buyItem` once. There is no second way to take coins.
 * 3. **The venue decides the price, and it is never told one.** A quote is
 *    computed here from the venue's own multiplier. A client message carries
 *    a venue id and an item id and nothing else: a client that can name its
 *    own price buys a sofa for one coin.
 *
 * Pure, like the rest of this package: the clock comes in, no wall clock is
 * read, no random is rolled, and refusals come back as codes so the words
 * stay in `packages/content`.
 */

import { buyItem, type Holdings, type PurchaseDone, type WalletClock } from '@roomate/sim';

/**
 * What a venue is, in one word, for its sign and its silhouette.
 *
 * `dealer` is the odd one: it has a door, a keeper and hours like the
 * rest, and sells nothing off a shelf. A vehicle has an ownership record
 * and a place at the kerb, so it goes through `buyVehicle` in
 * `packages/sim` and never through `buyAtVenue` below.
 */
export type VenueKind = 'stall' | 'shop' | 'grocer' | 'showroom' | 'market' | 'dealer';

/** Which end of a shelf a venue buys from. */
export type ShelfEnd = 'cheap' | 'dear' | 'spread';

/**
 * One shelf: a slice of one catalogue category.
 *
 * `depth` is how many lines the venue carries, and `end` is which ones. A
 * corner shop takes the six cheapest of a category and a showroom takes the
 * dear end of the same one, which is why the same category reads as two
 * different shops without either keeping a list.
 */
export interface ShelfRule {
  /** A `CatalogueCategory`, kept as a string so the engine stays data-driven. */
  readonly category: string;
  readonly depth: number;
  readonly end: ShelfEnd;
}

/** When a door is open, in minutes since midnight on the sim clock. */
export interface OpeningHours {
  readonly opens: number;
  /** Past `opens` on the same day. Equal to `opens` means never shut. */
  readonly closes: number;
}

/** The person behind the counter. Nobody stands there saying nothing. */
export interface KeeperDef {
  readonly id: string;
  readonly name: string;
  /** A `PersonalityId`, so a keeper is built out of the system that exists. */
  readonly personality: string;
  /** Flat Lambert colours, matching the flat's material language. */
  readonly look: {
    readonly fur: string;
    readonly outfit: string;
    readonly trim: string;
  };
  /** Three of each, so nobody hears the same line twice running. */
  readonly lines: {
    readonly greeting: readonly [string, string, string, ...string[]];
    readonly haggle: readonly [string, string, string, ...string[]];
    readonly farewell: readonly [string, string, string, ...string[]];
  };
}

export type KeeperMood = 'greeting' | 'haggle' | 'farewell';

export interface VenueDef {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. Never "coming soon". */
  readonly line: string;
  readonly kind: VenueKind;
  /** The place id this venue trades at, for the map and the portal. */
  readonly place: string;
  readonly shelves: readonly ShelfRule[];
  /**
   * Lines this venue always carries, whatever the shelf rules pick.
   *
   * A shelf rule is a price band, and a price band can miss a staple: the
   * market's twenty cheapest pantry lines left it selling no eggs, no cheese
   * and no butter, which sent a raccoon across the district for one pot of
   * food. A staple is still a catalogue id and still priced by the venue's
   * own multiplier — this says what a shop would be embarrassing without,
   * not a second item list.
   */
  readonly staples?: readonly string[];
  /**
   * What this venue does to a catalogue price. Under one is the reason to
   * walk; over one is the price of not walking.
   */
  readonly priceMultiplier: number;
  readonly hours: OpeningHours;
  /** How many things a raccoon can carry out in one trip. */
  readonly carryLimit: number;
  readonly keeper: KeeperDef;
  /** Where a raccoon stands to be served, in the venue's own local metres. */
  readonly stand: { readonly x: number; readonly z: number; readonly facing: number };
}

/** One line of stock: an id out of the catalogue and what it costs there. */
export interface StockLine {
  readonly id: string;
  readonly priceMinor: number;
}

const MINUTES_PER_DAY = 1440;

/** Minutes since midnight, wrapped into a day. */
function wrap(minute: number): number {
  const inDay = minute % MINUTES_PER_DAY;
  return inDay < 0 ? inDay + MINUTES_PER_DAY : inDay;
}

/**
 * Whether the door is open at this minute.
 *
 * Hours that run past midnight are allowed and read the way a person reads
 * them: a venue open 07:00 to 23:00 is shut at three in the morning, and one
 * open 20:00 to 02:00 is open at one.
 */
export function isOpenAt(venue: VenueDef, minuteOfDay: number): boolean {
  const { opens, closes } = venue.hours;
  if (opens === closes) return true;
  const now = wrap(minuteOfDay);
  if (opens < closes) return now >= opens && now < closes;
  return now >= opens || now < closes;
}

/** Minutes until this venue opens. Zero while it is open. */
export function minutesUntilOpen(venue: VenueDef, minuteOfDay: number): number {
  if (isOpenAt(venue, minuteOfDay)) return 0;
  return wrap(venue.hours.opens - wrap(minuteOfDay));
}

/**
 * What one of something costs here, in minor units.
 *
 * Rounded to a whole Coin, so a price tag never carries a fraction, and
 * never below one Coin, so nothing is ever free by rounding.
 */
export function priceAtVenue(venue: VenueDef, basePriceMinor: number): number {
  const scaled = basePriceMinor * venue.priceMultiplier;
  return Math.max(100, Math.round(scaled / 100) * 100);
}

/** The venue's own stock line for an item, or null when it is not on sale. */
export function stockLine(stock: readonly StockLine[], itemId: string): StockLine | null {
  return stock.find((entry) => entry.id === itemId) ?? null;
}

/**
 * One item's price at several venues, dearest last.
 *
 * This is the whole reason a market is worth the walk: the comparison has to
 * be a value the interface can render, not a sentence somebody wrote once.
 * Venues that do not stock the item are left out rather than shown at zero.
 */
export interface VenueQuote {
  readonly venueId: string;
  readonly venueName: string;
  readonly priceMinor: number;
  /** Against the cheapest quote in the same list: 0 on the cheapest. */
  readonly overCheapestMinor: number;
  readonly open: boolean;
}

export function compareVenues(
  itemId: string,
  venues: readonly { readonly venue: VenueDef; readonly stock: readonly StockLine[] }[],
  minuteOfDay: number,
): readonly VenueQuote[] {
  const found = venues.flatMap(({ venue, stock }) => {
    const line = stockLine(stock, itemId);
    if (line === null) return [];
    return [
      {
        venueId: venue.id,
        venueName: venue.name,
        priceMinor: priceAtVenue(venue, line.priceMinor),
        open: isOpenAt(venue, minuteOfDay),
      },
    ];
  });
  const cheapest = found.reduce(
    (low, entry) => (entry.priceMinor < low ? entry.priceMinor : low),
    Number.MAX_SAFE_INTEGER,
  );
  return found
    .map((entry) => ({ ...entry, overCheapestMinor: entry.priceMinor - cheapest }))
    .sort((a, b) => a.priceMinor - b.priceMinor || a.venueId.localeCompare(b.venueId));
}

export type VenueRefusalCode = 'shut' | 'not-stocked' | 'bad-count' | 'hands-full' | 'purchase';

export interface VenueRefused {
  readonly ok: false;
  readonly code: VenueRefusalCode;
  /** Only on `purchase`: the sentence the one purchase path wrote. */
  readonly line?: string;
  /** Only on `shut`: the minute it opens, for the line the door says. */
  readonly opensAt?: number;
}

export interface VenueBought extends PurchaseDone {
  readonly venueId: string;
  /** What was actually charged for one, so a receipt never recomputes it. */
  readonly unitPriceMinor: number;
}

export type VenueBuyResult = VenueBought | VenueRefused;

/** Everything one purchase at a counter needs to know. */
export interface VenueOrder {
  readonly venue: VenueDef;
  /** The venue's resolved shelves. Content builds these off the catalogue. */
  readonly stock: readonly StockLine[];
  readonly itemId: string;
  readonly count: number;
  /** The sim clock. Nothing here reads a wall clock. */
  readonly at: WalletClock;
  /** How many things are already in the arms. */
  readonly carrying: number;
}

/**
 * Buy at a counter.
 *
 * The gates are the venue's: the door, the shelf, the arms. Once they are
 * passed the purchase is `buyItem` and only `buyItem` — one call, which
 * either moves the coins and writes the line together or does neither.
 *
 * The price is computed here, from the venue's own multiplier, and never
 * taken from the caller. An intent off the wire carries `venue` and `itemId`;
 * what either is worth is looked up on this side.
 */
/** The counter's answer before any coin moves: the price of one, or why not. */
export type VenueQuoted = { readonly ok: true; readonly unitPriceMinor: number } | VenueRefused;

/**
 * The venue's own gates, and what one costs here.
 *
 * The door, the shelf and the arms. Whoever settles the purchase asks this
 * first and hands the price to the till (`buyOnce` in `packages/sim`), so the
 * price is never the caller's to name.
 */
export function quoteAtVenue(
  order: Omit<VenueOrder, 'at'> & { readonly at: WalletClock },
): VenueQuoted {
  const { venue, stock, itemId, count, at, carrying } = order;
  if (!Number.isInteger(count) || count < 1) return { ok: false, code: 'bad-count' };
  if (!isOpenAt(venue, at.minuteOfDay)) {
    return { ok: false, code: 'shut', opensAt: venue.hours.opens };
  }
  const line = stockLine(stock, itemId);
  if (line === null) return { ok: false, code: 'not-stocked' };
  if (carrying + count > venue.carryLimit) return { ok: false, code: 'hands-full' };
  return { ok: true, unitPriceMinor: priceAtVenue(venue, line.priceMinor) };
}

export function buyAtVenue(holdings: Holdings, order: VenueOrder): VenueBuyResult {
  const quote = quoteAtVenue(order);
  if (!quote.ok) return quote;
  const done = buyItem(holdings, order.itemId, order.at, order.count, quote.unitPriceMinor);
  if (!done.ok) return { ok: false, code: 'purchase', line: done.reason };

  return { ...done, venueId: order.venue.id, unitPriceMinor: quote.unitPriceMinor };
}

/**
 * What a whole order comes to here, for the tag beside the quantity stepper.
 *
 * The same arithmetic `buyAtVenue` does, exported so a screen can show the
 * total before the player commits — and so there is no second place that
 * works out a price with a slightly different rounding rule.
 */
export function orderTotalMinor(
  venue: VenueDef,
  stock: readonly StockLine[],
  itemId: string,
  count: number,
): number {
  const line = stockLine(stock, itemId);
  if (line === null || !Number.isInteger(count) || count < 1) return 0;
  return priceAtVenue(venue, line.priceMinor) * count;
}

/**
 * Which line the keeper says, chosen without a random.
 *
 * The seeded RNG belongs to the household simulation and a shopkeeper is not
 * part of it, so the choice is made from values that are already shared:
 * the keeper, the mood and the sim minute. Two clients standing at the same
 * stall on the same minute hear the same sentence, which is what matters,
 * and nothing here reaches for `Math.random`.
 */
export function keeperLine(keeper: KeeperDef, mood: KeeperMood, minuteOfDay: number): string {
  const lines = keeper.lines[mood];
  let hash = 2166136261;
  for (const char of `${keeper.id}:${mood}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  const step = Math.floor(wrap(minuteOfDay) / 7);
  const index = Math.abs((hash >>> 0) + step) % lines.length;
  // Every mood is declared with at least three lines, so the index is in
  // range by construction; the fallback is the first line rather than an
  // assertion, so a hand-edited keeper file cannot crash a shop.
  return lines[index] ?? lines[0];
}
