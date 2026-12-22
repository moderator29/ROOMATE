/**
 * What each raccoon does when he first stands in the hall, as data.
 *
 * He drops in, his weight settles, and then he is himself for two or three
 * seconds: a look at something in the hall, a face, and whatever is written
 * on the big box he brought. One row a raccoon; anyone without a row gets
 * `USUAL_ARRIVAL`, and adding a row is all it takes to give him his own.
 *
 * Nothing here is money: the meter is a joke on the wall, not a bill.
 */

import type { CharacterId } from './characters.js';
import type { Expression } from './face/expressions.js';

/** The things in the hall there are to look at. Where they are: `STAGE_HOME.spots`. */
export type HallSpot = 'box' | 'socks' | 'meter' | 'stairs';

export interface ArrivalBeat {
  /** Seconds after he lands, and how long he keeps looking. */
  readonly at: number;
  readonly for: number;
  readonly look: HallSpot;
  /** How far round he goes to it, 0 (eyes only) to 1 (all the way). */
  readonly turn: number;
  readonly face: Expression;
}

export interface StageArrival {
  /** What is written on the big box. Two short lines at most. */
  readonly boxSays: readonly string[];
  readonly beats: readonly ArrivalBeat[];
  /** The box jumps when he lands: there is nothing in it. */
  readonly boxIsEmpty?: boolean;
  /** The meter runs while he looks at it. */
  readonly meterRuns?: boolean;
}

export const USUAL_ARRIVAL: StageArrival = {
  boxSays: ['KITCHEN?'],
  beats: [{ at: 0.7, for: 0.9, look: 'box', turn: 0.6, face: 'happy' }],
};

export const STAGE_ARRIVALS: Readonly<Partial<Record<CharacterId, StageArrival>>> = {
  /* He looks at the box, then at you. The box is your job. */
  boss: {
    boxSays: ['YOU', 'CARRY IT'],
    beats: [
      { at: 0.6, for: 0.9, look: 'box', turn: 0.75, face: 'suspicious' },
      { at: 1.5, for: 1.3, look: 'stairs', turn: 0, face: 'smug' },
    ],
  },
  /* First thing he does in any home: he checks the meter. It is already running. */
  billpayer: {
    boxSays: ['RECEIPTS', 'A TO M'],
    beats: [
      { at: 0.5, for: 1.6, look: 'meter', turn: 1, face: 'suspicious' },
      { at: 2.1, for: 1.3, look: 'box', turn: 0, face: 'deadpan' },
    ],
    meterRuns: true,
  },
  /* The box is not his. He checks whether anybody saw, and brazens it out. */
  freeloader: {
    boxSays: ['PROPERTY', 'OF FLAT 4B'],
    beats: [
      { at: 0.5, for: 0.8, look: 'box', turn: 0.8, face: 'nervous' },
      { at: 1.3, for: 0.7, look: 'stairs', turn: 0.9, face: 'nervous' },
      { at: 2.0, for: 1.3, look: 'box', turn: 0, face: 'cheeky' },
    ],
  },
  /* It jumps when he lands, because it is empty. */
  cryptodegen: {
    boxSays: ['PROFITS'],
    beats: [
      { at: 0.35, for: 1.2, look: 'box', turn: 0.9, face: 'gasp' },
      { at: 1.55, for: 1.5, look: 'socks', turn: 0, face: 'giggle' },
    ],
    boxIsEmpty: true,
  },
};

export function arrivalOf(id: CharacterId): StageArrival {
  return STAGE_ARRIVALS[id] ?? USUAL_ARRIVAL;
}

/** What he is doing this long after landing, or null once he has settled in. */
export function beatAt(arrival: StageArrival, sinceLanded: number): ArrivalBeat | null {
  return (
    arrival.beats.find((beat) => sinceLanded >= beat.at && sinceLanded < beat.at + beat.for) ?? null
  );
}
