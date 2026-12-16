/**
 * The numbers the shop flows run on (`packages/sim/src/shopflow`): how fast
 * people walk in a shop, how long they look, how often they change their
 * mind, how the staff restock, and how a lift is boarded. Seconds and metres.
 */

export const SHOP_FLOW = {
  /** A shopper's walk between the aisles, and a member of staff's brisker one. */
  walkMps: 1.0,
  staffMps: 1.2,
  /** Looking at a shelf before taking something, least and most. */
  browseSeconds: [2.5, 6] as const,
  /** Turning it over in the paws before keeping it or putting it back. */
  holdSeconds: 2.2,
  /** The chance he puts it back and tries another shelf, and the most shelves he tries. */
  putBackChance: 0.35,
  maxShelves: 3,
  /** At the till: scanning one item, and paying. */
  scanSeconds: 1.2,
  paySeconds: 2.4,
  /** A shelf down to this share of full is restocked. */
  restockBelow: 0.5,
  /** Items a member of staff carries out from the stockroom in one go. */
  carryItems: 8,
  /** Seconds to put one item on the shelf. */
  stackSeconds: 0.6,
  /** A lift rider steps in only once the doors are this open, and is clear of them this fast. */
  liftBoardOpenness: 1,
  liftStepSeconds: 1.1,
} as const;
