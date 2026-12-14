/**
 * The car plate: every floor the lift of Number 14 has a button for.
 *
 * The building is six floors and the game has built three of them. A lift
 * that silently offered three buttons would be a lift that lies about the
 * building it is in, and a button that does nothing when pressed is the
 * thing CLAUDE.md §6 and `docs/world/WORLD-DIRECTIVE.md` both forbid by
 * name. So all six are on the plate and the three that do not open say why,
 * in one short line each, the way the neighbours' doors do.
 *
 * Where a stop goes is a place id and nothing else: the panel looks the
 * portal up by destination, so a floor becomes reachable the day its landing
 * is built and this table does not change.
 *
 * The words here are the building's own, like the portal labels beside them,
 * rather than shell copy: a lift plate is world data, and a floor added to
 * the world should not need a second edit in a screen table.
 */

import { GROUND_FLOOR, HOME_FLOOR, TOP_FLOOR } from '../city/places.js';
import { OVERNIGHT_LIFT_INDICATORS, OVERNIGHT_STOPS } from '../leisure/lift.js';
import { TERN_LIFT_INDICATORS, TERN_LIFT_STOPS } from '../homes/places.js';

export interface LiftStopDef {
  /** Storeys above the ground. The ground floor is 0. */
  readonly level: number;
  /** What is on the button. One or two characters, never a word. */
  readonly plate: string;
  /** What the panel reads out beside the button. */
  readonly name: string;
  /** The place the lift opens onto, or null when it does not stop there. */
  readonly place: string | null;
  /** Why it does not stop. Required when `place` is null; twelve words or fewer. */
  readonly shutLine?: string;
}

/**
 * Number 14's plate, top button first, the way a lift panel is read.
 *
 * The three shut floors are not placeholders for floors to come: they are
 * three reasons a building has doors nobody opens, and they stay funny and
 * true whether or not a landing is ever built behind them.
 */
export const NUMBER_14_STOPS: readonly LiftStopDef[] = [
  { level: 5, plate: '5', name: 'Fifth floor', place: TOP_FLOOR },
  {
    level: 4,
    plate: '4',
    name: 'Fourth floor',
    place: null,
    shutLine: 'The landlord keeps this one locked, and keeps the key.',
  },
  { level: 3, plate: '3', name: 'Third floor', place: HOME_FLOOR },
  {
    level: 2,
    plate: '2',
    name: 'Second floor',
    place: null,
    shutLine: 'Still drying out. The carpet went in a skip.',
  },
  {
    level: 1,
    plate: '1',
    name: 'First floor',
    place: null,
    shutLine: 'Taped over. The tape is older than the lift.',
  },
  { level: 0, plate: 'G', name: 'Ground floor', place: GROUND_FLOOR },
];

/** The words the panel itself needs, beyond the floors' own. */
export const LIFT_COPY = {
  /** The pill in the thumb zone, and the panel's heading. */
  call: 'Lift',
  /** Under the heading, so a player knows which lift they are standing at. */
  here: 'You are on this floor',
  /** What the car is doing while a crossing runs. */
  moving: 'On the way',
  /** A floor that is built, but that this car does not reach from here. */
  notStopping: 'The car does not stop here from this floor.',
} as const;

/**
 * What the indicator over each landing's lift doors reads.
 *
 * Keyed by the lift object's id, because that is what the prop builder is
 * handed. It is the one place in the building a number is worth reading:
 * step out of the car and the plate over the doors says which floor you are
 * on, without a word of interface.
 */
export const LIFT_INDICATORS: Readonly<Record<string, string>> = {
  'lift-ground': 'G',
  'lift-third': '3',
  'lift-fifth': '5',
  ...OVERNIGHT_LIFT_INDICATORS,
  /* Tern House, Lane 26: `homes/places.ts`. */
  ...TERN_LIFT_INDICATORS,
};

/**
 * Every lift plate in the world, one per building with a lift. A landing
 * belongs to exactly one, so the plate a panel shows is found by the floor
 * the raccoon is standing on.
 */
export const LIFT_PLATES: readonly (readonly LiftStopDef[])[] = [
  NUMBER_14_STOPS,
  OVERNIGHT_STOPS,
  TERN_LIFT_STOPS,
];

/** The plate of the building whose lift stops at this place, or Number 14's. */
export function liftPlateAt(place: string): readonly LiftStopDef[] {
  return LIFT_PLATES.find((plate) => plate.some((stop) => stop.place === place)) ?? NUMBER_14_STOPS;
}

/** The stop that serves a place, if the lift stops there at all. */
export function stopAt(place: string): LiftStopDef | null {
  for (const plate of LIFT_PLATES) {
    const stop = plate.find((candidate) => candidate.place === place);
    if (stop !== undefined) return stop;
  }
  return null;
}

/** True when a building's lift serves this place. */
export function liftServes(place: string): boolean {
  return stopAt(place) !== null;
}
