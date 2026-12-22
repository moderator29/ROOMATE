/**
 * The Damp Biscuit, inside: a wood and glass room in the old boathouse.
 *
 * Every point is `[x, z]` in the boathouse's own frame, metres: the middle
 * of the lake doors is the origin, +z looks out over the lake, so the room
 * runs back along -z. Someone coming in from the deck has +x on his right.
 * Heights are above the cafe's floor and follow the shared seat and table
 * heights (`docs/DECISIONS.md`, 22 December).
 */

export type CafePoint = readonly [number, number];

export interface CafeTable {
  readonly id: string;
  readonly at: CafePoint;
  /** How far the pair of stools is turned round it, radians. */
  readonly turn: number;
  /** Who sits there on an ordinary day: the left stool, the right one. */
  readonly taken: readonly [boolean, boolean];
}

export const GREEN_CAFE = {
  /** Where the room is judged from: a few steps in, looking down it to the stove. */
  entry: { at: [-0.4, -5], look: Math.PI - 0.3 },
  /** The windows in the wall behind the counter: middles, width, sill and height. */
  backWindows: { x: [-2.55, -0.85, 0.85], width: 1.44, sill: 0.96, height: 1.72 },
  /** The counter stops short of the left wall: the keeper's way round. */
  counter: { at: [-0.95, -9.05], width: 4.1, depth: 0.7, height: 0.8 },
  /** The iron stove under the chimney, on a stone hearth. */
  stove: { at: [2.5, -9.35], hearth: [2.1, 1.7] },
  /** The bench by the stove, along the right wall. */
  bench: { at: [3.72, -7.25], long: 1.5 },
  /** The lamps, but for the one over each table. */
  lamps: [
    [-1.9, -8.95],
    [-0.1, -8.95],
  ],
  beams: [-1.7, -4.4, -7.1, -9.7],
  /** Tub number four, retired, on ropes from the roof. */
  tub: { at: [1.35, -8.2], hangs: 2.72 },
  /** The one dry biscuit, under glass: metres right of the counter's middle. */
  dryOne: 0.86,
  /** The runner from the doors to the counter, and the menu standing at the end of it. */
  runner: { x: 0.12, from: -0.75, to: -8.3, width: 1.25 },
  menu: { at: [1.28, -8.3], turn: -0.32 },
  /** Wet feet, from the doors to the stove. */
  trail: [
    [0.3, -1],
    [0.5, -3.4],
    [0.7, -5.4],
    [2, -7.9],
  ],
  /** Biscuits pegged out to dry over the stove. */
  line: { from: [1.2, -9.55], to: [3.8, -9], height: 1.98, pegged: 8 },
  /** Boots drying on the hearth, a pair each. */
  boots: [
    [1.72, -8.72],
    [2.1, -8.62],
    [3.3, -8.8],
  ],
  /** The duck who left the queue, warming its front. */
  duck: { at: [2.62, -8.28] },
} as const;

/** Tables for two, named so a resident can be given a chair (`cafeSeat`). */
export const GREEN_CAFE_TABLES: readonly CafeTable[] = [
  { id: 'counter', at: [-1.35, -7], turn: 0.35, taken: [true, true] },
  { id: 'stove', at: [1.55, -6.75], turn: -0.5, taken: [false, true] },
  { id: 'lake', at: [-1.95, -4.35], turn: 1.25, taken: [false, true] },
  { id: 'park', at: [2.95, -4.2], turn: -0.1, taken: [true, true] },
  { id: 'door-left', at: [-2.9, -1.75], turn: 0, taken: [false, true] },
  { id: 'door-right', at: [2.9, -1.75], turn: 0, taken: [true, false] },
];

/** Metres from a table's middle to a stool's. */
export const GREEN_CAFE_REACH = 0.74;

/** Where a stool stands and which way its sitter looks, a turn from facing the lake. */
export function cafeSeat(
  table: CafeTable,
  side: 'left' | 'right',
): { readonly at: CafePoint; readonly look: number } {
  const s = side === 'left' ? -1 : 1;
  return {
    at: [
      table.at[0] + Math.cos(table.turn) * s * GREEN_CAFE_REACH,
      table.at[1] - Math.sin(table.turn) * s * GREEN_CAFE_REACH,
    ],
    look: table.turn - (s * Math.PI) / 2,
  };
}

/** Everyone else indoors: the keeper, whoever is being served, and the bench by the stove. */
export const GREEN_CAFE_STANDS = [
  { id: 'keeper', at: [-0.75, -9.95], look: 0.1 },
  { id: 'served', at: [-1.75, -8.3], look: Math.PI - 0.1 },
  { id: 'stove-seat', at: [3.64, -7], look: -Math.PI / 2 - 0.35 },
] as const satisfies readonly { id: string; at: CafePoint; look: number }[];

export const GREEN_CAFE_WORDS = {
  menu: ['Tea, hot', 'Tea, regretted', 'Biscuit, damp', 'Biscuit, very'],
  dry: ['THE DRY ONE', 'Not for sale.'],
  tub: ['No. 4', 'Retired. Sank with dignity.'],
} as const;
