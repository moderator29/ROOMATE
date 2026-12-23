/** Nights out, the hotel, showrooms and lettings. Pictures: `tools/render/thresholds/entrances/nights.py`. */

import {
  DEALER,
  DEEP_END_PLACE,
  KEYTURN_PLACE,
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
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
  /** The ninth floor: a brass lift with a sun on its doors, 9 on the dial over it. */
  'overnight-ninth': {
    place: OVERNIGHT_FLOOR_9,
    opening: { x: 0.4254, y: 0.4591, width: 0.1491, height: 0.3509 },
    leaves: 2,
    opens: 'slide',
    ground: '#98705c',
  },
  /** A glass porch on the hotel's roof under its name in lights, the pool and the city behind. */
  'overnight-roof': {
    place: OVERNIGHT_ROOF,
    opening: { x: 0.4412, y: 0.5282, width: 0.1176, height: 0.2941 },
    leaves: 1,
    opens: 'swing',
    ground: '#4a4058',
  },
  /** A terracotta door with 904 on it, the card's own light, a covered supper on the carpet. */
  'room-904': {
    place: OVERNIGHT_ROOM_904,
    opening: { x: 0.4357, y: 0.3452, width: 0.1286, height: 0.4365 },
    leaves: 1,
    opens: 'swing',
    ground: '#8d5a4a',
  },
} as const satisfies Readonly<Record<string, Entrance>>;
