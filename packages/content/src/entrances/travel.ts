/**
 * Travel and open air. Pictures: `travel.py` and `open_air.py` in
 * `tools/render/thresholds/entrances/`.
 */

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
  /** The mouth of Market Row: its iron arch, a folding gate, the shops going away behind. */
  'market-row': {
    place: SEED_DISTRICT,
    opening: { x: 0.3885, y: 0.4744, width: 0.2231, height: 0.3269 },
    leaves: 2,
    opens: 'slide',
    ground: '#a5a09a',
  },
  /** A garden gate with nobody's name on it: what open ground borrows until its own is drawn. */
  outdoors: {
    place: null,
    opening: { x: 0.4167, y: 0.537, width: 0.1667, height: 0.25 },
    leaves: 2,
    opens: 'swing',
    ground: '#b9b4ae',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
