/**
 * The counter a shop with no inside of its own trades over, on its own
 * pavement. One set of numbers for whoever draws it, whoever stands at it
 * and whoever walks round it.
 *
 * The pavement is 2.4 m, about a metre of it behind the door's own spot and
 * 1.6 m in front, and it has to hold the keeper, the counter, the customer
 * and somebody going past. Until 22 December the counter stood across the
 * middle of it: the shoppers were stood inside it with their heads on the
 * top, and the player was served in the road.
 *
 * Everything is measured from the door's spot, metres, out towards the road.
 */

import { MARKET_STALL_BUILT } from './market.js';

export const SHOP_COUNTER = {
  /** The middle of the counter. */
  outM: 0,
  width: 2.8,
  depth: 0.6,
  /** The market's own height, which was measured against the people at it. */
  height: MARKET_STALL_BUILT.height,
  /** From the counter's middle to the shop's glass: the keeper's, and nobody else's. */
  behindM: 1.1,
  /** How far to each side of it people on the pavement start to walk round. */
  approachM: 1.4,
  /** Where the keeper stands, behind it and clear of the shop's glass. */
  keeperOutM: -0.6,
  /** Where a customer stands, and the queue along the front from there. */
  customerOutM: 0.65,
  /** Where the player is served. */
  playerOutM: 0.95,
  /** The room a body needs beside it. */
  clearM: 0.25,
  /** The canopy over it, and how far out its two legs stand. */
  canopyOutM: 0.25,
  legsOutM: 0.62,
} as const;
