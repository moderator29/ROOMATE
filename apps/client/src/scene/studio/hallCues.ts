/**
 * What the hall and the raccoons in it tell each other, once a frame.
 *
 * One object a stage, written and read inside the render loop, so nothing
 * here causes a render: when the one standing here got to his mark, where
 * everybody's feet are, and whether somebody is looking at the meter.
 */

import { Vector3 } from 'three';

/** How many can be in the hall at once: one here and two on their way out. */
export const HALL_PLACES = 3;
/** Four points a raccoon: heel and toe, left then right. */
const POINTS = 4;
/** Every point of every foot the floor may have to shade. */
export const HALL_FEET = HALL_PLACES * POINTS;
/** Feet that are nowhere are up here, where they throw no shadow. */
const NOWHERE = 99;

export interface HallCues {
  /** The stage's clock when he reached his mark, or null while nobody has. */
  landedAt: number | null;
  /** The stage's clock when somebody else was asked for, or null. */
  calledAt: number | null;
  /** Heel and toe of each foot in the world, four to a place in the hall. */
  readonly feet: readonly Vector3[];
  /** The one who belongs here has not got through the door yet. */
  unseen: boolean;
  /** He is looking at the meter, and it is running. */
  metering: boolean;
  /** His boxes in his arms: how far they are up, 0 to 1, and where. */
  readonly carried: { up: number; x: number; z: number; heading: number };
}

export function createHallCues(): HallCues {
  return {
    landedAt: null,
    calledAt: null,
    feet: Array.from({ length: HALL_FEET }, () => new Vector3(0, NOWHERE, 0)),
    unseen: false,
    metering: false,
    carried: { up: 0, x: 0, z: 0, heading: 0 },
  };
}

/** The four points of whoever has this place in the hall. */
export function feetOf(cues: HallCues, place: number): readonly Vector3[] {
  return cues.feet.slice(place * POINTS, (place + 1) * POINTS);
}

/** He has gone, and his shadow with him. */
export function liftFeet(cues: HallCues, place: number): void {
  for (const foot of feetOf(cues, place)) foot.set(0, NOWHERE, 0);
}

/** How far through its small shuffle the box of socks is, 0 while it keeps still. */
export function shuffleAt(
  clock: number,
  box: { readonly first: number; readonly every: number; readonly for: number },
): number {
  const into = (clock - box.first) % box.every;
  return clock < box.first || into > box.for ? 0 : into / box.for;
}
