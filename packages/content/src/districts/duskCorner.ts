/**
 * Palm Corner, the dusk corner street (times-square ref 07): a divided
 * avenue with a clipped hedge on its median, stucco blocks with tiled roofs
 * and lit cafés on the corner, palms against a blue sky, and cars along
 * the kerbs. Metres; the avenue runs along x, the cross street along z.
 */

export const DUSK_CORNER = {
  /** Half the median's width, and its hedge. */
  medianHalf: 1.3,
  hedgeHeight: 1.25,
  /** Each carriageway's width, from the median out. */
  carriageway: 7.4,
  pavement: 5,
  crossHalf: 5.5,
  lotDepth: 13,
  lotsFrom: -170,
  lotsTo: 170,
  storeys: [2, 3] as const,
  storey: 3.2,
  shopHeight: 4,
  /** A row of towers far behind, for the skyline. */
  towersZ: 150,
  lampEvery: 24,
  palmEvery: 13,
  fog: { near: 120, far: 1800 },
} as const;
