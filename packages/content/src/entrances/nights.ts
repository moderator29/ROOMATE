/** Nights out, the hotel, showrooms and lettings. Pictures: `tools/render/thresholds/entrances/nights.py`. */

import { OVERNIGHT_LOBBY } from '../city/places.js';
import type { Entrance } from './types.js';

export const NIGHTS_ENTRANCES = {
  /** The hotel at dusk: a plum canopy to the kerb, a brass drum of revolving doors, the tower behind. */
  overnight: {
    place: OVERNIGHT_LOBBY,
    opening: { x: 0.4213, y: 0.5333, width: 0.1573, height: 0.2778 },
    leaves: 2,
    opens: 'slide',
    ground: '#906856',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
