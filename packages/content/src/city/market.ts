/**
 * The market's stalls, and what they sell.
 *
 * The market's reason to exist is that it is the cheapest food in the game:
 * every multiplier below one is a reason to walk instead of buying at the
 * corner shop's fixed price, and the walk is what it costs. Stock is the
 * global item catalogue (`SHOP_ITEMS`) — the market is a place, not a second
 * catalogue, and certainly not a second purse.
 */

/**
 * How a stall is built around its serving spot.
 *
 * Every stall is a cart pushed flat against the hall, its keeper at one end
 * and whoever is buying at the other, both with the wall at their shoulder.
 * That way the whole market, queues and all, stands in the first strip of the
 * pavement and the clear lane goes by outside it (`PAVEMENT_ROOM`). Until 22
 * December the stalls stood across the footway, keeper behind and customer in
 * front, and left a third of a metre to walk in.
 */

import { REST } from '../interactions.js';
import { BUILD_SCALE } from './crowd.js';

export const MARKET_STALL = {
  /**
   * The counter, in metres: along the front, up, and front to back.
   *
   * The height is a raccoon's worktop as it stands on the pavement, so the
   * city's ruler is taken off here and put back in `MARKET_STALL_BUILT`.
   * It was 0.69 m of the kit's, 0.84 m built, sized for the people before
   * 14 December: at today's height that is a chin, and the keepers and
   * shoppers looked like heads left on the counter.
   */
  width: 1.24,
  height: REST.cutFor.worktopM / BUILD_SCALE,
  /** Front to back, from the wall out. */
  depth: 0.5,
  /** From the end of the cart to the middle of whoever stands at it, keeper or customer. */
  setbackM: 0.33,
  /**
   * The canopy over the counter.
   *
   * 2.9 by 1.9 m at 1.9 m up until 9 December, which on a 2.4 m pavement
   * was a shelf: it reached a metre past the counter at both ends and
   * floated clear of everything, because nothing held it up.
   * `day-market-stalls-844x390.png` of 8 December shows two of them
   * hanging over bare paving with no stall under them at all. It is the
   * counter's own width and depth now, and it stands on two legs.
   */
  awningWidth: 1.4,
  awningDepth: 0.62,
  awningHeight: 1.8,
  awningTilt: -0.18,
  /** The legs at the counter's front corners, which hold the canopy up. */
  legThick: 0.08,
  /**
   * The cloth across the front of the counter: how deep it hangs and how
   * far it stands proud of the boards.
   *
   * A market stall is a trestle with something coloured over the front of
   * it. Without this the counters were four identical white slabs, which
   * from the playing camera is a row of kerbstones.
   */
  valanceDrop: 0.42,
  valanceProud: 0.05,
} as const;

/**
 * The stall as it really stands on the pavement, with the city's ruler on.
 *
 * Every number above is authored in the kit's own metres, which were set
 * against a townsperson of about 1.31 m. The city has one ruler now
 * (`BUILD_SCALE`), so the stall grows with the people who use it: the
 * counter stays at the keeper's hip and the canopy stays over the tallest
 * head, because the proportion never changed, only the metre did.
 *
 * It is derived once, here, because two places build a stall from these
 * numbers and they must agree to the centimetre: the renderer
 * (`world/MarketStalls.tsx`) and the ground the crowd stands on
 * (`district/crowdGround.ts`), which pushes a body out of a stall's box and
 * puts the keeper behind it. The last time those two disagreed about where
 * a stall's face was, the keeper stood in the gutter and the shoppers
 * queued inside the counter.
 *
 * `awningTilt` is an angle, so it is not scaled.
 */
export const MARKET_STALL_BUILT = {
  width: MARKET_STALL.width * BUILD_SCALE,
  height: MARKET_STALL.height * BUILD_SCALE,
  depth: MARKET_STALL.depth * BUILD_SCALE,
  setbackM: MARKET_STALL.setbackM * BUILD_SCALE,
  awningWidth: MARKET_STALL.awningWidth * BUILD_SCALE,
  awningDepth: MARKET_STALL.awningDepth * BUILD_SCALE,
  awningHeight: MARKET_STALL.awningHeight * BUILD_SCALE,
  awningTilt: MARKET_STALL.awningTilt,
  legThick: MARKET_STALL.legThick * BUILD_SCALE,
  valanceDrop: MARKET_STALL.valanceDrop * BUILD_SCALE,
  valanceProud: MARKET_STALL.valanceProud * BUILD_SCALE,
} as const;

export const MARKET_ROW_MARKET = {
  id: 'market-row-market',
  name: 'Market Row stalls',
  line: 'Cheapest food in the city. Bring your own bag.',
  /** The city's price index. 1.00 is the global baseline. */
  priceIndex: 1,
  /** What one raccoon can carry home in a single trip. */
  carryLimit: 8,
  /*
   * **Where the four stalls stand, along the hall's own frontage.**
   *
   * `stand` is the customer's end, in the hall's own metres: 0.4 m out from
   * its wall and looking along it at the keeper. Each has room behind it for
   * its queue before the next stall's keeper, and the hall's door at 0 is clear.
   *
   * Who is behind each counter.
   *
   * The market had one keeper for four stalls and they stood in the hall's
   * doorway, so the four counters a player actually buys at were tables
   * with nobody at them — a queue at an empty stall, which is the thing
   * reference lesson 4 is against. Pell is the market's own keeper and
   * comes out onto his crates; the other three are `KEEPERS` entries of
   * their own, so each counter is a different person with their own lines.
   * They cost the renderer nothing: the crowd is instanced and a keeper is
   * a matrix in it (`apps/client/src/world/life/Crowd.tsx`).
   */
  stalls: [
    {
      id: 'stall-produce',
      keeperId: 'pell' as const,
      name: 'The dry goods stall',
      kind: 'dry-goods' as const,
      itemIds: ['instant-noodles', 'biscuit-tin'],
      priceMultiplier: 0.72,
      stand: { x: -9.6, z: 5.55, facing: -Math.PI / 2 },
    },
    {
      id: 'stall-coffee',
      keeperId: 'juno' as const,
      name: 'The coffee cart',
      kind: 'street-food' as const,
      itemIds: ['good-coffee'],
      priceMultiplier: 0.84,
      stand: { x: -4.2, z: 5.55, facing: -Math.PI / 2 },
    },
    {
      id: 'stall-house',
      keeperId: 'rask' as const,
      name: 'The household stall',
      kind: 'household' as const,
      itemIds: ['rubber-gloves', 'house-plant', 'hall-rug'],
      priceMultiplier: 0.78,
      stand: { x: 3.6, z: 5.55, facing: -Math.PI / 2 },
    },
    {
      id: 'stall-secondhand',
      keeperId: 'vell' as const,
      name: 'The second-hand table',
      kind: 'secondhand' as const,
      itemIds: ['desk-lamp', 'tool-box', 'flat-cap'],
      priceMultiplier: 0.65,
      stand: { x: 8.9, z: 5.55, facing: -Math.PI / 2 },
    },
  ],
} as const;

/** What the game says when a purchase cannot happen. One line each. */
export const MARKET_REFUSAL = {
  'not-stocked': 'Not on this stall. Try the next one.',
  'not-enough-coins': 'Not enough coins. The stallholder waits.',
  'hands-full': 'Your arms are full. Take it home first.',
  'bad-quantity': 'Pick a number the stallholder can count.',
} as const;
