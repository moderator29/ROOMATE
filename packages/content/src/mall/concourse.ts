/**
 * What makes the Galleria's ground floor this mall and no other: the floor's
 * inlay, the sculpture hung in the atrium, the museum piece by the doors and
 * the market stalls down the spine.
 *
 * The joke of this floor is the sculpture and the plinth. The mall hung
 * every odd sock its launderette ever found in the atrium and called it art;
 * and it keeps the bin the first raccoon ate from behind a velvet rope, lit
 * like a crown.
 *
 * Mall metres: x west to east along the atrium, z south to north across it.
 * Everything that stands on the floor is a footprint in `mall/place.ts`.
 */

/**
 * Where a raccoon comes in: a few paces past the doors, on the walk down the
 * north side, with the Original Bin on his right, the flower stall ahead on
 * his left and the shops all the way down.
 */
export const CONCOURSE_ARRIVAL = { x: -31, z: 5.9, facing: 90 } as const;

/** The floor's inlay, laid flush: colours, and where the two ribbons run. */
export const CONCOURSE_INLAY = {
  colours: {
    ribbon: '#1d4a47',
    ribbonLight: '#2f6f66',
    edge: '#c79a4a',
    cream: '#efe1c6',
    clay: '#c4683f',
    ink: '#2a2523',
  },
  /** Each ribbon weaves along its side of the spine: `z = middle + sway * sin(x)`. */
  ribbon: {
    x0: -29.4,
    x1: 29.6,
    middle: 6.9,
    sway: 1.05,
    /** One whole wave every this many metres. */
    wave: 15,
    width: 1.7,
    edge: 0.09,
    /** Metres between the cross-pieces: small enough that the curve reads as one. */
    step: 0.5,
  },
  /** The paw set in the floor inside the doors: the pad's radius, and how far the ring round it stands off. */
  paw: { x: -33.4, z: 0, pad: 1.5, ring: 4.4, ringWidth: 0.26 },
  /** Rounds of clay and cream where the walk crosses from side to side. */
  rounds: [
    { x: -4.2, z: 0, radius: 1.5 },
    { x: 9.6, z: 0, radius: 1.8 },
    { x: 28, z: 0, radius: 1.8 },
  ],
} as const;

/** `Odd Ones Out`: the socks hung in the atrium, in two turns of a slow spiral. */
export const SOCK_MOBILE = {
  x: -17,
  z: 0,
  /** The lowest sock hangs here, clear of a head on the escalator; the highest this. */
  low: 7.6,
  high: 14.6,
  count: 46,
  turns: 2.25,
  /** The spiral's radius at the foot and at the top. */
  radiusLow: 1.6,
  radiusHigh: 3.9,
  /** A sock's height, metres. They are big socks. */
  sock: 1.15,
  /** Seconds for the whole piece to turn once, and how far each sock swings, radians. */
  turnSeconds: 95,
  swing: 0.16,
  colours: [
    '#d9573d',
    '#f0b23a',
    '#2f7f79',
    '#e98aa0',
    '#3e5fa8',
    '#f3e6cf',
    '#7fae54',
    '#7b4a86',
    '#e77f35',
    '#5fb3c8',
  ],
} as const;

/** The Original Bin, on its plinth, four posts and a rope round it. */
export const ORIGINAL_BIN = {
  x: -26.6,
  z: 7.75,
  plinth: 0.95,
  plinthHeight: 0.34,
  bin: { radius: 0.29, height: 0.72 },
  /** Half the side of the square the rope makes. */
  rope: 0.98,
  postHeight: 0.72,
  velvet: '#8e1f2f',
} as const;

export type StallKind = 'flowers' | 'balloons' | 'tails';

export interface ConcourseStall {
  readonly id: string;
  readonly kind: StallKind;
  readonly x: number;
  readonly z: number;
  /** The side its counter opens to, along z. */
  readonly faces: 1 | -1;
  /** The awning's two stripes. */
  readonly stripes: readonly [string, string];
  /** What it says on the board, and the small print under it. */
  readonly name: string;
  readonly line: string;
}

export const STALL_SIZE = { width: 2.3, depth: 1.1, counter: 0.6, awning: 2.15 } as const;

export const CONCOURSE_STALLS: readonly ConcourseStall[] = [
  {
    id: 'stall-flowers',
    kind: 'flowers',
    x: -19.4,
    z: 3.35,
    faces: 1,
    stripes: ['#2f7f5f', '#f7ecd6'],
    name: 'Sorry Flowers',
    line: 'Small sorry 4. Kitchen fire 40.',
  },
  {
    id: 'stall-balloons',
    kind: 'balloons',
    x: -19.4,
    z: -3.35,
    faces: -1,
    stripes: ['#d9573d', '#f7ecd6'],
    name: 'Up, Up and Pay',
    line: 'Balloons. No refunds on the sky.',
  },
  {
    id: 'stall-tails',
    kind: 'tails',
    x: -7.6,
    z: 3.35,
    faces: 1,
    stripes: ['#3e5fa8', '#f7ecd6'],
    name: 'Fluff While You Wait',
    line: 'Tails done in ten minutes. Ears extra.',
  },
];

/** What is written on the bin's plaque and the sculpture's. */
export const CONCOURSE_NOTES = {
  bin: {
    name: 'The Original Bin',
    line: 'Please do not climb in. Again.',
  },
  socks: {
    name: 'Odd Ones Out',
    line: 'Forty-six single socks. On loan from your dryer.',
  },
} as const;

/** The light a shop front throws on the floor in front of it, and a stall's under its awning. */
export const CONCOURSE_POOLS = {
  shop: { reach: 3.6, colour: '#ffcf8f', strength: 0.5 },
  stall: { radius: 2.1, colour: '#ffc983', strength: 0.5 },
  plinth: { radius: 1.7, colour: '#ffe2ad', strength: 0.85 },
} as const;

/** The upper galleries' inlay: one ribbon down each side, straighter than the ground floor's. */
export const GALLERY_INLAY = {
  l1: { ribbon: '#8c3b2e', ribbonLight: '#b4553d' },
  l2: { ribbon: '#23405e', ribbonLight: '#3b6288' },
  /** The film reel set in Level 2's floor, outside the cinema. */
  reel: { x: -30.6, z: 0, radius: 3.1 },
  middle: 10.1,
  sway: 0.28,
  wave: 15,
  width: 1.1,
} as const;

/**
 * Level 1's joke: a rope maze to the one shutter in the mall that has never
 * gone up. Everybody in it joined because somebody else had.
 */
export const LONG_QUEUE = {
  /** The shut unit it leads to (`units.ts`, `l1-n6`). */
  unit: 'l1-n6',
  x0: 22.9,
  x1: 29.3,
  z0: 8.75,
  z1: 11.35,
  /** Rope runs along x inside the maze, first to last. */
  lanes: 3,
  postHeight: 0.72,
  velvet: '#23405e',
  /** How many are in it. */
  waiting: 9,
  /**
   * Those the ropes have no room for, from the maze's mouth back along the
   * columns to where he comes in, off the walkers' lane. The last has turned
   * round: he takes whoever arrives for the next in line.
   */
  tail: [
    { x: 22.0, z: 8.95 },
    { x: 21.2, z: 8.85 },
    { x: 20.4, z: 8.75 },
    { x: 19.6, z: 8.68 },
    { x: 18.8, z: 8.62 },
    { x: 17.9, z: 8.7 },
  ],
  sign: { name: 'Queue here', line: 'For what is at the front of the queue.' },
  shutter: { name: 'Opening soon', line: 'Now serving 4. You are 6,012.' },
} as const;

/** Level 2's: a dropped doughnut, taped off and mourned. */
export const DOUGHNUT_SHRINE = {
  x: -12.4,
  z: 8.9,
  /** Half the side of the taped square. */
  tape: 1.15,
  icing: '#ef8fb1',
  sponge: '#d79a4e',
  /** Who has come: how many stand round it. */
  mourners: 4,
  note: { name: 'Gone too soon', line: 'Dropped at 12.04. The five-second rule was not enough.' },
} as const;
