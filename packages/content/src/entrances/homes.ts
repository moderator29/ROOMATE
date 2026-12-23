/** Homes, halls and landings. Pictures: `tools/render/thresholds/entrances/homes.py`. */

import { GROUND_FLOOR, HOME_FLOOR } from '../city/places.js';
import { GLASSHOUSE_PLACE, NUMBER_4_GROUND } from '../homes/places.js';
import { LANDLORD_HOME_PLACE } from '../landlord/places.js';
import type { Entrance } from './types.js';

export const HOMES_ENTRANCES = {
  /** The house on the Row: a stone stoop, railings, tall black doors, 14 in the light over them. */
  'number-14': {
    place: GROUND_FLOOR,
    opening: { x: 0.4457, y: 0.4082, width: 0.1087, height: 0.2959 },
    leaves: 2,
    opens: 'swing',
    ground: '#b09a84',
  },
  /** A white gabled house: a brick path, a timber porch, 4 on a slate. */
  'number-4': {
    place: NUMBER_4_GROUND,
    opening: { x: 0.449, y: 0.5724, width: 0.0691, height: 0.2357 },
    leaves: 1,
    opens: 'swing',
    ground: '#9da596',
  },
  /** A flat-roofed pavilion of glass among trees, one wall of it slides. */
  glasshouse: {
    place: GLASSHOUSE_PLACE,
    opening: { x: 0.4143, y: 0.5, width: 0.1714, height: 0.2976 },
    leaves: 1,
    opens: 'slide',
    ground: '#97a386',
  },
  /** The landlord's broad brick front, a porch on four columns, 9 in iron. */
  'number-9': {
    place: LANDLORD_HOME_PLACE,
    opening: { x: 0.4482, y: 0.5122, width: 0.1037, height: 0.2642 },
    leaves: 2,
    opens: 'swing',
    ground: '#a48d7a',
  },
  /** Number 14's old lift, its folding gate, 3 on the dial. */
  'number-14-third': {
    place: HOME_FLOOR,
    opening: { x: 0.4266, y: 0.4022, width: 0.1467, height: 0.3986 },
    leaves: 1,
    opens: 'slide',
    ground: '#a57f58',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
