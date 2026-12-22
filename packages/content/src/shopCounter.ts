/**
 * The corner shop's counter: the numbers behind the shop screen.
 *
 * The screen is a place, not a list. The keeper stands behind his counter,
 * what was tapped stands on it, and the shelves run on below. Everything
 * here is in metres at the raccoon's scale, so a tin on the counter, a tin
 * on the shelf behind him and a tin in the flat are one size.
 */

export const SHOP_COUNTER = {
  /** Under this much hunger (100 is full) the first shelf is what fills him. */
  hungryBelow: 60,
  /** How many things stand on that first shelf: one board of a phone, and of anything wider. */
  firstShelf: 3,
  firstShelfWide: 6,
  /** Metres the biggest thing on the counter may be; furniture is shown as a model of itself. */
  largestOnCounter: 0.3,
  /** How long, after a purchase, a second tap is taken for the first one's. */
  settleMs: 450,
  /** Seconds a thing takes to turn once round as it is put down, and how far it is lowered. */
  turnSeconds: 1.1,
  liftMetres: 0.09,
  /** How long he keeps doing something after a tap, before he goes back to waiting. */
  reactMs: 1100,
} as const;

/** What the keeper says, twelve words or fewer, read and never voiced. */
export const KEEPER_LINES = {
  hungry: 'Hungry? First shelf. Do not argue.',
  fed: 'You look fed. Suspicious, but welcome.',
  scaleModel: 'Real one is bigger. Mostly.',
  short: 'Good taste. Come back with {amount} more.',
  bought: [
    'Pleasure. No refunds.',
    'Sold. Tell nobody the price.',
    'Good choice. I ate the other one.',
  ],
  failed: 'The till is sulking. Nothing was charged.',
} as const;

/** One of his lines for a sale, a different one each time: `sales` is how many he has made. */
export function soldLine(sales: number): string {
  return KEEPER_LINES.bought[sales % KEEPER_LINES.bought.length] ?? KEEPER_LINES.bought[0];
}
