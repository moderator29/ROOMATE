/**
 * The fabric banners hung down the atrium from the skylight's frame (16
 * December, the founder's interiors directive: hanging banners, signage and
 * wayfinding in a mall with vertical depth). Words are wayfinding first,
 * like a real centre: where the food is, what is on, how late it opens.
 * Placed clear of the bridges and escalators, over the open void, long
 * enough to be seen from the ground floor and from the galleries.
 */

export interface MallBanner {
  /** Plan position of the banner's middle, metres. */
  readonly x: number;
  readonly z: number;
  /** Two short lines, upper case. */
  readonly lines: readonly [string, string];
  readonly ground: string;
  readonly ink: string;
  /** The accent: a bar under the first line and a band at the foot. */
  readonly accent: string;
}

export const MALL_BANNER_SIZE = {
  width: 1.5,
  /** How far each hangs down from the roof slab. */
  drop: 7.6,
  /** Hung this far below the roof slab's underside. */
  gap: 0.6,
} as const;

export const MALL_BANNERS: readonly MallBanner[] = [
  {
    x: -3,
    z: -3.6,
    lines: ['FOOD HALL', 'LEVEL 2'],
    ground: '#1f3b4d',
    ink: '#fdf6e8',
    accent: '#e8b64a',
  },
  {
    x: 1,
    z: 3.6,
    lines: ['WINTER', 'MARKET'],
    ground: '#b23a2e',
    ink: '#fff6e6',
    accent: '#f4d38a',
  },
  {
    x: 12,
    z: -3.6,
    lines: ['OPEN', 'TILL LATE'],
    ground: '#f2ead8',
    ink: '#203040',
    accent: '#e8b64a',
  },
  {
    x: -16,
    z: 3.6,
    lines: ['NEW', 'SEASON'],
    ground: '#2d6a4f',
    ink: '#ffffff',
    accent: '#f6c859',
  },
];
