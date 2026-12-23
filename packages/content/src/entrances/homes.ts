/** Homes, halls and landings. Pictures: `tools/render/thresholds/entrances/homes.py`. */

import { GROUND_FLOOR, HOME_FLOOR, TOP_FLOOR } from '../city/places.js';
import {
  GLASSHOUSE_PLACE,
  NUMBER_4_GROUND,
  NUMBER_4_UPPER,
  TERN_12A,
  TERN_HOUSE_PLACE,
  TERN_TWELFTH,
} from '../homes/places.js';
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
  /** A walnut door the height of the wall, a line of light beside it, 12A on the stone. */
  'studio-12a': {
    place: TERN_12A,
    opening: { x: 0.393, y: 0.2442, width: 0.1302, height: 0.5523 },
    leaves: 1,
    opens: 'swing',
    ground: '#a18d74',
  },
  /** Tern House's lift at the twelfth floor, the city at evening through the window beside it. */
  'tern-house-twelfth': {
    place: TERN_TWELFTH,
    opening: { x: 0.368, y: 0.4333, width: 0.124, height: 0.375 },
    leaves: 2,
    opens: 'slide',
    ground: '#a07c63',
  },
  /** A tower's portico of tall bronze fins on the quay, the lobby behind its glass. */
  'tern-house': {
    place: TERN_HOUSE_PLACE,
    opening: { x: 0.4, y: 0.4889, width: 0.2, height: 0.3111 },
    leaves: 2,
    opens: 'slide',
    ground: '#8d6f56',
  },
  /** The head of Number 4's stairs: white rails, a window on the garden, an orange door. */
  'number-4-up': {
    place: NUMBER_4_UPPER,
    opening: { x: 0.5, y: 0.3254, width: 0.1143, height: 0.4167 },
    leaves: 1,
    opens: 'swing',
    ground: '#b5b5a4',
  },
  /** The top of Number 14 under its roof light: the last door, and a 5 on the wall. */
  'number-14-fifth': {
    place: TOP_FLOOR,
    opening: { x: 0.4096, y: 0.3794, width: 0.1064, height: 0.3812 },
    leaves: 1,
    opens: 'swing',
    ground: '#ab9a80',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
