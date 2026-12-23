/** Food and shops. Pictures: `tools/render/thresholds/entrances/shops.py`. */

import type { Entrance } from './types.js';

export const SHOPS_ENTRANCES = {
  /** Nobody's name on it: what a shop, a club or a showroom borrows until its own is drawn. */
  shopfront: {
    place: null,
    opening: { x: 0.3948, y: 0.4855, width: 0.0852, height: 0.3188 },
    leaves: 1,
    opens: 'swing',
    ground: '#a08f76',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
