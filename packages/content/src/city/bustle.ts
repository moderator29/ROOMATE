/**
 * The passing crowd in a place, as data (the founder, 16 December, after
 * Film 2 v1: "city vibes busy people around ... especially in malls
 * airports"). A place's `PlaceCrowdDef` holds the people with a part to
 * play: staff at posts, visitors in seats, queues. Its `bustle` is everyone
 * else: people who come in by a door, stop at a few places worth stopping
 * at, sit for a while, and leave by a door, all day, more of them at the
 * busy hours.
 *
 * A place declares only where things are:
 *
 * - `doors`: where people come in and go out, with the way in;
 * - `spots`: places worth stopping at (a board, a shelf, a desk, a window),
 *   each with which way to face and how long people stay;
 * - `seats`: groups of objects with `restAt` anchors people sit on;
 * - `trips`: what a visit is, as steps, each picking one of a few spots or
 *   seat groups; and what people carry on that trip.
 *
 * How they get between those is worked out from the interior's own
 * walkability grid (the one the player's click-to-move uses), so a route
 * never goes through a wall, a desk or the staff, and a place that moves its
 * furniture needs no new paths. The client's `world/people/placeBustle.ts`
 * walks them; its tests check every bustle for people in furniture, seats
 * shared at once, and quiet hours that are never empty.
 *
 * Metres in the interior's own frame, degrees (0 is +Z), seconds.
 */

import type { FloorPoint } from './people.js';

/** What a passer-by has in their hand. */
export type BustleCarry = 'case' | 'shopping' | 'coffee' | 'phone';

export interface BustleRange {
  readonly min: number;
  readonly max: number;
}

/** A doorway: the point just inside it, and the way into the place. */
export interface BustleDoor extends FloorPoint {
  readonly id: string;
  /** Degrees: the way somebody coming in walks. */
  readonly inward: number;
  /**
   * How far outside they appear and vanish: past the doors, out of the
   * light. Zero for a door they go through at once (a gate, a lift).
   */
  readonly outsideM: number;
}

/** Somewhere worth stopping: in front of a board, a shelf, a desk, a window. */
export interface BustleSpot extends FloorPoint {
  readonly id: string;
  /** Degrees: the way they face while they stop. */
  readonly facing: number;
  /** How long they stay, seconds. */
  readonly linger: BustleRange;
  /** People spread over a circle this wide rather than all on one point. */
  readonly spread: number;
  /** Looking at something in their paws: a phone, a boarding pass. */
  readonly busy?: boolean;
}

/** Seats taken as one choice: a row of gate seats, the benches by a fountain. */
export interface BustleSeats {
  readonly id: string;
  /** Objects with sitting `restAt` anchors. */
  readonly objects: readonly string[];
  readonly linger: BustleRange;
}

export interface BustleStep {
  /** Spot or seat-group ids: one is picked. */
  readonly at: readonly string[];
  /** The share of visits that make this stop. Left out: all of them. */
  readonly chance?: number;
}

/** One kind of visit: in by a door, a few stops, out by a door. */
export interface BustleTrip {
  readonly id: string;
  /** How often this visit is picked, against the others. */
  readonly weight: number;
  readonly from: readonly string[];
  readonly steps: readonly BustleStep[];
  readonly to: readonly string[];
  /** The share carrying each thing; what is left carries nothing. */
  readonly carry: Readonly<Partial<Record<BustleCarry, number>>>;
}

export interface PlaceBustleDef {
  /** Looks, paces and every choice are seeded from this. */
  readonly seed: string;
  /** People in the place at its busiest hour. */
  readonly people: number;
  /** The share of `people` in, hour by hour (24 values), never zero while open. */
  readonly busyByHour: readonly number[];
  /** Metres a second, picked per person. */
  readonly pace: BustleRange;
  readonly doors: readonly BustleDoor[];
  readonly spots: readonly BustleSpot[];
  readonly seats: readonly BustleSeats[];
  readonly trips: readonly BustleTrip[];
}

/** The numbers every place's passing crowd shares. */
export const PLACE_BUSTLE = {
  /** Seconds between one visit and the next, outside. */
  offstage: { min: 4, max: 30 },
  /** Seconds somebody the hour does not need waits outside before trying again. */
  idleSeconds: 20,
  /** How far in front of a seat they stop before turning and sitting, metres. */
  seatApproachM: 0.55,
  /** Kept this far from staff, queues and seated visitors when routing, metres. */
  personClearM: 0.55,
  /** The most people a bustle can show at once, over its `people`: the crowd's spare instances. */
  spare: 8,
} as const;

/** How busy a bustle is at a sim hour, 0 to 1. */
export function bustleBusyAt(def: PlaceBustleDef, hour: number): number {
  const index = ((Math.floor(hour) % 24) + 24) % 24;
  return def.busyByHour[index] ?? 0;
}
