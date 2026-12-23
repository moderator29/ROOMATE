/** Travel and open air. Pictures: `tools/render/thresholds/entrances/travel.py`. */

import { AIRPORT, SEED_DISTRICT } from '../city/places.js';
import type { Entrance } from './types.js';

export const TRAVEL_ENTRANCES = {
  /** Riverside International's glass front, its name over the canopy, the hall and its board behind. */
  airport: {
    place: AIRPORT,
    opening: { x: 0.3806, y: 0.4892, width: 0.2387, height: 0.3172 },
    leaves: 2,
    opens: 'slide',
    ground: '#b9b0a2',
  },
  /** Out onto the Row through a green door in a brick entry, the shops across the street behind it. */
  'market-row': {
    place: SEED_DISTRICT,
    opening: { x: 0.3812, y: 0.2812, width: 0.2375, height: 0.5208 },
    leaves: 2,
    opens: 'swing',
    ground: '#6e4636',
  },
  /** Nobody's name on it: what open ground borrows until its own is drawn. */
  outdoors: {
    place: null,
    opening: { x: 0.3812, y: 0.2812, width: 0.2375, height: 0.5208 },
    leaves: 2,
    opens: 'slide',
    ground: '#a39c90',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
