/**
 * Travel and open air. Pictures: `travel.py` and `open_air.py` in
 * `tools/render/thresholds/entrances/`.
 */

import { AIRPORT, GLASSWHARF, HOSPITAL, SEED_DISTRICT, THE_GREEN } from '../city/places.js';
import { SQUARE_PLACE } from '../city/square.js';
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
  /** A white clinic with a teal porch, its coral heart, and one broad pane. */
  'the-mend': {
    place: HOSPITAL,
    opening: { x: 0.425, y: 0.494, width: 0.15, height: 0.2976 },
    leaves: 1,
    opens: 'slide',
    ground: '#d3d6d4',
  },
  /** The great glazed arch of Riverside Central, its clock, the barriers and the trains behind. */
  station: {
    place: null,
    opening: { x: 0.3906, y: 0.5365, width: 0.2188, height: 0.2708 },
    leaves: 2,
    opens: 'slide',
    ground: '#4d4560',
  },
  /** A way through under a glass bridge, low panes that slide aside, the plaza's water and trees behind. */
  'glasswharf-plaza': {
    place: GLASSWHARF,
    opening: { x: 0.3867, y: 0.6722, width: 0.2267, height: 0.1278 },
    leaves: 2,
    opens: 'slide',
    ground: '#cfc8ba',
  },
  /** A white stone arch hung with lamps, the fountain and the bandstand through it. */
  'fairlight-square': {
    place: SQUARE_PLACE,
    opening: { x: 0.4071, y: 0.6607, width: 0.1857, height: 0.1369 },
    leaves: 2,
    opens: 'swing',
    ground: '#c9ab95',
  },
  /** The park's iron gates between brick piers, its name on a painted board over them. */
  'the-green': {
    place: THE_GREEN,
    opening: { x: 0.3962, y: 0.5064, width: 0.2077, height: 0.3013 },
    leaves: 2,
    opens: 'swing',
    ground: '#a9b0a0',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
