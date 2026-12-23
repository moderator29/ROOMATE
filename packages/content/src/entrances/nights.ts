/** Nights out, the hotel, showrooms and lettings. Pictures: `tools/render/thresholds/entrances/nights.py`. */

import {
  DEALER,
  DEEP_END_PLACE,
  KEYTURN_PLACE,
  OVERNIGHT_LOBBY,
  SHORT_LEASE_SHOWROOM_PLACE,
  SHOWROOM,
  SOCIAL_VENUE,
} from '../city/places.js';
import { KEYHOLE_PLACE } from '../landlord/places.js';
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
  /** A brick theatre front: a marquee of bulbs under a tin moon, buttoned doors with portholes. */
  'long-night': {
    place: SOCIAL_VENUE,
    opening: { x: 0.4286, y: 0.5464, width: 0.1429, height: 0.281 },
    leaves: 2,
    opens: 'swing',
    ground: '#764b55',
  },
  /** The old baths: a stone arch up three steps, neon waves over it, one steel door with a round window. */
  'deep-end': {
    place: DEEP_END_PLACE,
    opening: { x: 0.4327, y: 0.5353, width: 0.1346, height: 0.2564 },
    leaves: 1,
    opens: 'slide',
    ground: '#605d69',
  },
  /** A long wall of dark stone, lit windows, an oak door that turns on its middle. */
  'long-room': {
    place: SHOWROOM,
    opening: { x: 0.4412, y: 0.424, width: 0.1176, height: 0.3922 },
    leaves: 1,
    opens: 'swing',
    ground: '#968475',
  },
  /** A black glass box, one frameless pane two storeys high, one car on a lit turntable. */
  keyturn: {
    place: KEYTURN_PLACE,
    opening: { x: 0.3906, y: 0.3594, width: 0.2188, height: 0.4479 },
    leaves: 1,
    opens: 'slide',
    ground: '#6e7582',
  },
  /** A gabled garage in sage brick; its glazed door goes up. */
  'short-lease': {
    place: DEALER,
    opening: { x: 0.3889, y: 0.4965, width: 0.2222, height: 0.3299 },
    leaves: 1,
    opens: 'up',
    ground: '#a59586',
  },
  /** A drive-in bay under a long mustard canopy, the name standing on it. */
  'short-lease-glasswharf': {
    place: SHORT_LEASE_SHOWROOM_PLACE,
    opening: { x: 0.3942, y: 0.5299, width: 0.2115, height: 0.2938 },
    leaves: 1,
    opens: 'slide',
    ground: '#988374',
  },
  /** A gabled green shopfront between brick houses, a brass keyhole cut through the door. */
  keyhole: {
    place: KEYHOLE_PLACE,
    opening: { x: 0.3885, y: 0.5577, width: 0.08, height: 0.2885 },
    leaves: 1,
    opens: 'swing',
    ground: '#b0a08c',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
