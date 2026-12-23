/** Food and shops. Pictures: `tools/render/thresholds/entrances/shops.py`. */

import {
  CLOTHING_STALL,
  CORNER_SHOP,
  FORKYARD_PLACE,
  GROCER,
  HARDWARE_STALL,
  MARKET_BUILDING,
} from '../city/places.js';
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
  /** Lit steps up to a glass hall at dusk, a portal like a fork's tines, a kitchen in every colour behind. */
  forkyard: {
    place: FORKYARD_PLACE,
    opening: { x: 0.4441, y: 0.4167, width: 0.1118, height: 0.3137 },
    leaves: 1,
    opens: 'swing',
    ground: '#7a5b4c',
  },
  /** The last shop still open: a narrow house between shut ones, one bright window, late evening. */
  'late-shelf': {
    place: CORNER_SHOP,
    opening: { x: 0.3886, y: 0.5013, width: 0.0742, height: 0.2778 },
    leaves: 1,
    opens: 'swing',
    ground: '#392924',
  },
  /** A grocer's with no front: a wall of crates, a stable door through it, its name on the side of a crate. */
  'green-crate': {
    place: GROCER,
    opening: { x: 0.4625, y: 0.5257, width: 0.075, height: 0.2598 },
    leaves: 1,
    opens: 'swing',
    ground: '#b0a9a0',
  },
  /** A pink door with an oval of glass, set back between two bays of coats and dresses. */
  'second-thread': {
    place: CLOTHING_STALL,
    opening: { x: 0.4615, y: 0.5051, width: 0.0769, height: 0.2769 },
    leaves: 1,
    opens: 'swing',
    ground: '#afa093',
  },
  /** A blue tin shed: a rolling shutter with the light on behind it, tools outside, a bucket and nail on the roof. */
  'nail-and-bucket': {
    place: HARDWARE_STALL,
    opening: { x: 0.4242, y: 0.5013, width: 0.1515, height: 0.2841 },
    leaves: 1,
    opens: 'up',
    ground: '#afa8a0',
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
