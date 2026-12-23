/** Food and shops. Pictures: `tools/render/thresholds/entrances/shops.py`. */

import type { Entrance } from './types.js';

export const SHOPS_ENTRANCES = {
  /** Nobody's name on it: what a shop, a club or a showroom borrows until its own is drawn. */
  shopfront: {
    place: null,
    opening: { x: 0.3812, y: 0.2812, width: 0.2375, height: 0.5208 },
    leaves: 2,
    opens: 'swing',
    ground: '#5d6a66',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
