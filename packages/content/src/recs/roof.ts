/**
 * The roof as a park (W-11 in `docs/IDEAS.md`).
 *
 * A roof deck is made from a plan rectangle and a level. The kit divides it
 * into three levels (a deck, seat-steps, a raised garden) and puts on it the
 * things a roof park has: a pool from the pool kit, planter slots, fire-pit
 * circles, a bar counter, a glass rail all round and the lift that reaches
 * it. Seat-steps are rows of seat points, so a film night or a set can use
 * them.
 *
 * Lanes 10 and 27 own roofs, with Lanes 13 and 18 for events:
 * `docs/design/recs/W-11.md`.
 */

import type { LiftStopDef } from '../building/lift.js';
import { poolFromRect, type PoolDef, type PoolRect } from './pool.js';
import type { RecsClimateBand, PlanterSlot } from './slots.js';

export interface RoofRect {
  /** Centre, metres. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

export interface RoofFirePit {
  readonly x: number;
  readonly z: number;
  /** Radius of the seat ring, metres. */
  readonly radius: number;
  readonly seats: number;
}

export interface RoofBar {
  readonly x: number;
  readonly z: number;
  readonly length: number;
  /** Radians about Y. The stools stand on the +z side before turning. */
  readonly rotY: number;
  readonly stools: number;
}

export interface RoofDeckDef {
  readonly id: string;
  /** The whole roof. */
  readonly rect: RoofRect;
  /** Height of the deck above the ground, metres. */
  readonly level: number;
  /** The deck: the lowest level, where the lift arrives. */
  readonly deck: RoofRect;
  /** The seat-steps between the deck and the garden. */
  readonly steps: RoofRect;
  readonly stepRows: number;
  /** The garden: the highest level. */
  readonly garden: RoofRect;
  readonly pool: PoolDef | null;
  readonly firePits: readonly RoofFirePit[];
  readonly bar: RoofBar | null;
  /** The lift core: its centre and the way its doors face, radians about Y. */
  readonly lift: { readonly x: number; readonly z: number; readonly facing: number };
  readonly planters: readonly PlanterSlot[];
  readonly band: RecsClimateBand;
}

/** Sizes shared by every roof park. */
export const ROOF_KIT = {
  /** Each seat-step: how high and how deep. A seat, not a stair. */
  stepRise: 0.42,
  stepGoing: 0.95,
  /** One raccoon per this many metres of step. */
  seatEvery: 0.8,
  railHeight: 1.15,
  /** The lift core's footprint and height. */
  liftCore: { width: 3, depth: 2.6, height: 3.1 },
  barDepth: 0.7,
  barHeight: 1.08,
  stoolEvery: 0.75,
  /** Seconds a lift takes per storey, for the ride to the roof. */
  liftSecondsPerStorey: 1.4,
  /** A screen for film nights at the foot of the seat-steps. */
  screen: { width: 5.5, height: 3.1 },
} as const;

export interface RoofOptions {
  readonly band?: RecsClimateBand;
  readonly pool?: boolean;
  readonly bar?: boolean;
  readonly stepRows?: number;
}

/**
 * A roof park from a plan rectangle. West to east: the deck with the pool
 * and the bar, the seat-steps, the garden with the fire pits. The lift core
 * stands at the back of the deck.
 */
export function roofDeckFromRect(
  id: string,
  rect: RoofRect,
  level: number,
  options: RoofOptions = {},
): RoofDeckDef {
  const rows = options.stepRows ?? 3;
  const west = rect.x - rect.width / 2;
  const stepsWidth = rows * ROOF_KIT.stepGoing;
  const deckWidth = (rect.width - stepsWidth) * 0.56;
  const gardenWidth = rect.width - stepsWidth - deckWidth;
  const deck: RoofRect = {
    x: west + deckWidth / 2,
    z: rect.z,
    width: deckWidth,
    depth: rect.depth,
  };
  const steps: RoofRect = {
    x: west + deckWidth + stepsWidth / 2,
    z: rect.z,
    width: stepsWidth,
    depth: rect.depth,
  };
  const garden: RoofRect = {
    x: west + deckWidth + stepsWidth + gardenWidth / 2,
    z: rect.z,
    width: gardenWidth,
    depth: rect.depth,
  };
  const gardenTop = level + rows * ROOF_KIT.stepRise;
  const front = rect.z + rect.depth / 2;
  const back = rect.z - rect.depth / 2;

  /* The pool's far side is the roof's own edge: the water runs out to the view. */
  const poolDepth = Math.min(4.6, rect.depth * 0.26);
  const poolRect: PoolRect = {
    x: deck.x - deckWidth * 0.08,
    z: front - 0.55 - poolDepth / 2,
    width: Math.min(12, deckWidth * 0.62),
    depth: poolDepth,
  };
  const pool =
    options.pool === false
      ? null
      : poolFromRect(`${id}-pool`, poolRect, 1.5, {
          level,
          infinityEdge: 'south',
          loungerSide: 'north',
          shallow: 1,
        });

  const pits: RoofFirePit[] = [
    { x: garden.x - gardenWidth * 0.14, z: rect.z + rect.depth * 0.2, radius: 1.7, seats: 6 },
    { x: garden.x + gardenWidth * 0.16, z: rect.z - rect.depth * 0.22, radius: 1.5, seats: 5 },
  ];

  const edge = 0.75;
  const planters: PlanterSlot[] = [
    /* Along the back of the garden and its far end: the green edge of the roof. */
    {
      kind: 'roof-bed',
      x: garden.x,
      y: gardenTop + 0.55,
      z: back + edge,
      length: gardenWidth - 1.6,
      width: 1.1,
      rotY: 0,
    },
    {
      kind: 'roof-bed',
      x: rect.x + rect.width / 2 - edge,
      y: gardenTop + 0.55,
      z: rect.z,
      length: rect.depth - 3.4,
      width: 1.1,
      rotY: Math.PI / 2,
    },
    {
      kind: 'roof-bed',
      x: garden.x,
      y: gardenTop + 0.55,
      z: front - edge,
      length: gardenWidth - 1.6,
      width: 1.1,
      rotY: 0,
    },
    /* Slab-edge planters on the deck, either side of the lift. */
    {
      kind: 'slab-edge',
      x: deck.x - deckWidth * 0.3,
      y: level + 0.55,
      z: back + 0.6,
      length: deckWidth * 0.26,
      width: 0.8,
      rotY: 0,
    },
    {
      kind: 'slab-edge',
      x: west + 0.6,
      y: level + 0.55,
      z: rect.z - rect.depth * 0.12,
      length: rect.depth * 0.36,
      width: 0.8,
      rotY: Math.PI / 2,
    },
  ];

  return {
    id,
    rect,
    level,
    deck,
    steps,
    stepRows: rows,
    garden,
    pool,
    firePits: pits,
    bar:
      options.bar === false
        ? null
        : {
            x: deck.x + deckWidth * 0.2,
            z: back + 1.5,
            length: Math.min(5.5, deckWidth * 0.34),
            rotY: 0,
            stools: 5,
          },
    lift: { x: deck.x - deckWidth * 0.08, z: back + ROOF_KIT.liftCore.depth / 2 + 0.1, facing: 0 },
    planters,
    band: options.band ?? 'temperate',
  };
}

/** The working example: a podium roof 38 m by 22 m, three retail storeys up. */
export const EXAMPLE_ROOF: RoofDeckDef = roofDeckFromRect(
  'quay-podium-roof',
  { x: 0, z: 0, width: 38, depth: 22 },
  13.5,
  { band: 'temperate' },
);

/** The storeys under the example roof, at their heights. The roof is the stop above the last. */
export const EXAMPLE_ROOF_STOREYS = 3;

/** The lift that reaches the example roof: every stop is real except the two shop floors. */
export const EXAMPLE_ROOF_STOPS: readonly LiftStopDef[] = [
  { level: 3, plate: 'R', name: 'Roof terrace', place: 'lab/roof' },
  {
    level: 2,
    plate: '2',
    name: 'Second floor',
    place: null,
    shutLine: 'Shops. They keep their own stairs.',
  },
  {
    level: 1,
    plate: '1',
    name: 'First floor',
    place: null,
    shutLine: 'Shops. They keep their own stairs.',
  },
  { level: 0, plate: 'G', name: 'Lobby', place: 'lab/roof/lobby' },
];
