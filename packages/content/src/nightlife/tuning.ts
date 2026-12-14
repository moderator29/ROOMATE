/**
 * The numbers behind a night out: how full a venue is at each hour, how
 * fast a door lets people in, how tickets sell, and what the door says.
 *
 * Product decisions, so they live here and the rules in `packages/sim`
 * read them. Lines are twelve words or fewer, funny and fair, and every
 * refusal points somewhere: `docs/design/NIGHTLIFE.md` §10.
 */

import type { NightVenueKind } from './types.js';

/**
 * How full each kind of venue is, as a share of capacity, at each hour
 * from midnight (index 0) to 23:00 (index 23), on an ordinary night. A
 * venue that is shut at an hour reads zero whatever this says.
 */
export const NIGHT_BUSY: Readonly<Record<NightVenueKind, readonly number[]>> = {
  //      0     1     2     3     4     5    6  7  8  9 10 11 12 13 14 15 16    17    18    19    20    21    22    23
  club: [0.86, 0.92, 0.8, 0.55, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0.6],
  rooftop: [
    0.55, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35, 0.7, 0.85, 0.8, 0.75, 0.7, 0.65,
  ],
  live: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35, 0.8, 0.95, 0.9, 0.4],
  'music-bar': [
    0.5, 0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.15, 0.25, 0.4, 0.55, 0.7, 0.8, 0.8, 0.7,
  ],
  'late-food': [
    0.75, 0.8, 0.85, 0.9, 0.6, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0.4, 0.5, 0.6,
  ],
};

export const NIGHT_DOOR = {
  /** An event night is this much busier, capped at full. */
  eventBoost: 1.2,
  /** Guests the door lets in a minute, by kind. The queue moves at this. */
  admitPerMinute: { club: 3, rooftop: 1.5, live: 8, 'music-bar': 2, 'late-food': 4 },
  /** Above this share of capacity a queue forms outside. */
  queueFrom: 0.7,
  /** People arriving a minute at a busy door, as a share of the admit rate. */
  arrivalShare: 0.9,
  /** The longest a queue ever reads, in sim minutes: past it, the door says full. */
  longestWaitMinutes: 45,
  /** One out, one in: a full venue still turns over this many a minute. */
  turnoverPerMinute: 1,
} as const;

/**
 * How tickets sell to the city before the player gets to them: the share
 * of the allocation gone, by how long is left before the doors.
 */
export const NIGHT_TICKETS = {
  /** A week out. */
  earlyShare: 0.35,
  /** On the night, at the doors. */
  lateShare: 0.97,
  /** Sales open this many sim days ahead. */
  onSaleDays: 7,
  /** Most tickets one player can hold for one night. */
  perPlayer: 1,
  /**
   * The share of every night's allocation the city never buys: it is held
   * for players, so a night only sells out when players have bought it up.
   * Ruling, 14 December: the first night out must be buyable at any hour
   * before its doors (day 1 included), and the city getting there first
   * had sold a headline night out from under a player in their first
   * evening.
   */
  playerReserve: 0.06,
  /**
   * On a headline night the city buys faster: fast enough to sell out, but
   * only in about the last three sim hours before the doors (ruling, 14
   * December), so move-in Friday's headline night is still buyable that
   * afternoon. Sold out once lateShare minus the climb still owed, times
   * this, reaches 1: (0.97 - 0.62 x 3/168) x 1.043 = 1.0.
   */
  headlineBoost: 1.043,
} as const;

/**
 * What the door reads off the outfit. Item ids from the one catalogue, so
 * a garment cannot be smart in one place and sleepwear in another.
 */
export const NIGHT_DRESS = {
  sleepwear: ['pyjama-set', 'dressing-gown'],
  smart: [
    'smart-blazer',
    'full-suit',
    'waistcoat',
    'linen-shirt',
    'denim-shirt',
    'smart-trousers',
    'wool-overcoat',
    'leather-jacket',
    'silk-scarf',
  ],
} as const;

/** A guest whose energy or sanity is under this is too wobbly to let in. */
export const NIGHT_WOBBLY_BELOW = 15;

/** What the door and the box office say. Twelve words or fewer each. */
export const NIGHT_LINES = {
  welcome: 'You are fine. In you go.',
  shut: 'We are shut. Come back tonight.',
  lastEntry: 'Last entry has gone. The night is going home.',
  full: 'Full. One out, one in. You are next soon.',
  sleepwear: 'Not in pyjamas. Home is that way.',
  notSmart: 'Smart only up top. The view dressed up, so must you.',
  group: 'Group too big. Pick your best friends.',
  wobbly: 'You look tired. Water is on us. Come back tomorrow.',
  ticketOnly: 'Ticket only tonight. The band insisted.',
  soldOut: 'Sold out. Every last ticket has gone.',
  past: 'That night has been and gone.',
  notOnSale: 'Not on sale yet. Check back nearer the night.',
  holding: 'You already have a ticket for this one.',
  short: 'Not enough in the wallet for this.',
  unknown: 'There is no such night on.',
  doorOnly: 'No tickets for this one. Pay at the door.',
  notOnMenu: 'Not on the menu here.',
  barShut: 'The bar is shut.',
  notIn: 'The bar serves the people inside. Door first.',
} as const;

/** The quarter's colour on the map and in accents: neon magenta. */
export const NIGHTLIFE_ACCENT = '#D13C8F';
