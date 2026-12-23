/**
 * The Damp Biscuit, inside: a wood and glass room in the old boathouse.
 *
 * Every point is `[x, z]` in the boathouse's own frame, metres: the middle
 * of the lake doors is the origin, +z looks out over the lake, so the room
 * runs back along -z. Someone coming in from the deck has +x on his right.
 * Heights are above the cafe's floor and follow the shared seat and table
 * heights (`docs/DECISIONS.md`, 22 December).
 */

import { brandById } from '../../brands/index.js';
import type { UnitSlot } from '../../commerce/slots.js';
import { greenHouse } from './greenLines.js';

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
  entry: { at: [-0.4, -5], look: Math.PI - 0.35 },
  /** The windows in the wall behind the counter: middles, width, sill and height. */
  backWindows: { x: [-2.95, -1.4, 0.15], width: 1.36, sill: 0.96, height: 1.72 },
  /** The counter stops short of the left wall: the keeper's way round. */
  counter: { at: [-1.2, -9.05], width: 3.8, depth: 0.7, height: 0.8 },
  /** The iron stove under the chimney, on a stone hearth. */
  stove: { at: [1.85, -9.35], hearth: [1.9, 1.7] },
  /** The bench by the stove, along the right wall. */
  bench: { at: [3.72, -7.25], long: 1.5 },
  /** The lamps, but for the one over each table. */
  lamps: [
    [-2.1, -8.95],
    [-0.45, -8.95],
  ],
  beams: [-1.7, -4.4, -7.1, -9.7],
  /** Tub number four, retired, on ropes from the roof. */
  tub: { at: [0.95, -8], hangs: 2.5 },
  /** The one dry biscuit, under glass: metres right of the counter's middle. */
  dryOne: 0.72,
  /** The runner from the doors to the counter, and the menu standing at the end of it. */
  runner: { x: 0.12, from: -0.75, to: -8.05, width: 1.05 },
  menu: { at: [0.55, -8.22], turn: -0.2 },
  /** Wet feet, from the doors to the stove. */
  trail: [
    [0.3, -1],
    [0.5, -3.4],
    [0.7, -5.4],
    [1.7, -7.9],
  ],
  /** Biscuits pegged out to dry over the stove. */
  line: { from: [0.85, -9.6], to: [3.2, -9.1], height: 1.98, pegged: 8 },
  /** The boards the keeper stands on, or nobody would know there was one: metres above the floor. */
  step: 0.24,
  /** Boots drying on the hearth, a pair each. */
  boots: [
    [1.36, -8.7],
    [2.48, -8.62],
    [2.85, -8.72],
  ],
  /** The duck who left the queue, warming its front. */
  duck: { at: [1.95, -8.2] },
} as const;

/** Tables for two, named so a resident can be given a chair (`cafeSeat`). */
export const GREEN_CAFE_TABLES: readonly CafeTable[] = [
  { id: 'counter', at: [-1.35, -7], turn: 0.35, taken: [true, true] },
  { id: 'stove', at: [1.55, -6.75], turn: -0.5, taken: [false, true] },
  { id: 'lake', at: [-1.95, -4.35], turn: 1.25, taken: [false, true] },
  { id: 'park', at: [2.95, -4.2], turn: -0.1, taken: [true, true] },
  { id: 'door-left', at: [-2.9, -1.75], turn: 0, taken: [false, false] },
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

/** The brand that trades here (`brands/food.ts`): its menu, its prices and its hours. */
export const GREEN_CAFE_BRAND = 'damp-biscuit';

/** What the chalk board has room for: the first four lines of the brand's own menu. */
export function cafeMenu(): readonly string[] {
  return (brandById(GREEN_CAFE_BRAND)?.menu ?? []).slice(0, 4).map((line) => line.name);
}

/** Where he stands to order: at the urn's end of the counter, clear of whoever is being served. */
export const GREEN_CAFE_ORDER: CafePoint = [-0.35, -8.15];

/**
 * The cafe's counter, as the shared ordering reads one (`playerOrderSpot`).
 * A slot only faces along the grid and the boathouse stands at an angle, so
 * this one is laid out from the spot he orders at, not from the counter.
 */
export function greenCafeCounter(): UnitSlot {
  const at = greenHouse().world(GREEN_CAFE_ORDER[0], GREEN_CAFE_ORDER[1]);
  const { width, depth, height } = GREEN_CAFE.counter;
  return {
    id: 'green-damp-biscuit',
    brandId: GREEN_CAFE_BRAND,
    x: at.x + width / 4,
    z: at.z - depth / 2 - 0.75,
    width,
    depth,
    height,
    facing: 0,
    sign: { bottom: 2.4, height: 0.86 },
  };
}

/** Everyone else indoors: the keeper, whoever is being served, and the bench by the stove. */
export const GREEN_CAFE_STANDS = [
  { id: 'keeper', at: [-0.12, -9.92], look: -0.1 },
  { id: 'served', at: [-1.75, -8.3], look: Math.PI - 0.1 },
  { id: 'stove-seat', at: [3.64, -7], look: -Math.PI / 2 - 0.35 },
] as const satisfies readonly { id: string; at: CafePoint; look: number }[];

export const GREEN_CAFE_WORDS = {
  dry: ['THE DRY ONE', 'Not for sale.'],
  tub: ['No. 4', 'Retired. Sank with dignity.'],
} as const;
