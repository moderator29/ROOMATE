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
 * `stand` is where a purchase happens, which is the counter — not a place
 * a body fits. Agent 3 found the crowd standing inside the stall with the
 * counter drawn over them to the waist, and the player buys from the same
 * number. So the prop is set back from the spot by half its own depth and
 * a little more, and the spot stays where the rules already put it.
 */
export const MARKET_STALL = {
  /**
   * The counter, in metres: along the front, up, and front to back.
   *
   * The height is measured against the people standing at it rather than
   * chosen. Lane S computed the crowd off its own constants: a median
   * townsperson is 1.31 m, and at the old 1.1 m the counter cut a keeper
   * across the face — 16% of him stood above it — while a short citizen at
   * 0.94 m vanished behind it altogether. A real market counter is about
   * 0.90 m against a 1.70 m adult, which is 53%; 0.69 m is that ratio
   * against 1.31 m, and the canopy and the width follow it down.
   */
  width: 2.4,
  height: 0.69,
  depth: 1.2,
  /** How far behind the serving spot the counter's near face stands. */
  setbackM: 0.35,
  /** The canopy leans out over the counter, a head clear of the tallest. */
  awningWidth: 2.9,
  awningDepth: 1.9,
  awningHeight: 1.9,
  awningTilt: -0.18,
} as const;

export const MARKET_ROW_MARKET = {
  id: 'market-row-market',
  name: 'Market Row stalls',
  line: 'Cheapest food in the city. Bring your own bag.',
  /** The city's price index. 1.00 is the global baseline. */
  priceIndex: 1,
  /** What one raccoon can carry home in a single trip. */
  carryLimit: 8,
  stalls: [
    {
      id: 'stall-produce',
      name: 'The dry goods stall',
      kind: 'dry-goods' as const,
      itemIds: ['instant-noodles', 'biscuit-tin'],
      priceMultiplier: 0.72,
      stand: { x: -7.5, z: 6.5, facing: Math.PI },
    },
    {
      id: 'stall-coffee',
      name: 'The coffee cart',
      kind: 'street-food' as const,
      itemIds: ['good-coffee'],
      priceMultiplier: 0.84,
      stand: { x: 0, z: 6.5, facing: Math.PI },
    },
    {
      id: 'stall-house',
      name: 'The household stall',
      kind: 'household' as const,
      itemIds: ['rubber-gloves', 'house-plant', 'hall-rug'],
      priceMultiplier: 0.78,
      stand: { x: 7.5, z: 6.5, facing: Math.PI },
    },
    {
      id: 'stall-secondhand',
      name: 'The second-hand table',
      kind: 'secondhand' as const,
      itemIds: ['desk-lamp', 'tool-box', 'flat-cap'],
      priceMultiplier: 0.65,
      stand: { x: 14, z: 6.5, facing: Math.PI },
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
