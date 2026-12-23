/** Food and shops. Pictures: `tools/render/thresholds/entrances/shops.py`. */

import { MARKET_BUILDING } from '../city/places.js';
import type { Entrance } from './types.js';

export const SHOPS_ENTRANCES = {
  /** A brick gable with its name painted on it, iron doors under a striped arch, the stalls behind. */
  'market-hall': {
    place: MARKET_BUILDING,
    opening: { x: 0.4147, y: 0.549, width: 0.1706, height: 0.2794 },
    leaves: 2,
    opens: 'swing',
    ground: '#957f66',
  },
  /** Nobody's name on it: what a shop, a club or a showroom borrows until its own is drawn. */
  shopfront: {
    place: null,
    opening: { x: 0.3948, y: 0.4855, width: 0.0852, height: 0.3188 },
    leaves: 1,
    opens: 'swing',
    ground: '#a08f76',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
