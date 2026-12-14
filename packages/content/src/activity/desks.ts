/**
 * Where an activity is booked in the world the player walks today.
 *
 * A desk is a spot in a place with a staffed counter: walk up, the card
 * opens, book and pay, and the activity runs. The first is the drop zone's
 * desk in the landside hall of Riverside International, beside Lane 1's
 * airfield, because the jump flies from there. More desks join as Lane 27's
 * leisure places land on this branch.
 */

import { AIRPORT } from '../city/places.js';
import type { ActivityId } from './types.js';

export interface ActivityDeskDef {
  readonly id: string;
  /** The place the desk stands in. */
  readonly place: string;
  /** Where the counter stands, in the place's metres, and which way it faces (degrees, 0 is +Z). */
  readonly at: { readonly x: number; readonly z: number; readonly facing: number };
  /** Where a raccoon stands to be served. */
  readonly serve: { readonly x: number; readonly z: number };
  /** Two or three words for the prompt. */
  readonly label: string;
  readonly activities: readonly ActivityId[];
}

export const ACTIVITY_DESKS: readonly ActivityDeskDef[] = [
  {
    id: 'drop-zone-desk',
    place: AIRPORT,
    at: { x: 0.9, z: 29.4, facing: 90 },
    serve: { x: 2.4, z: 29.4 },
    label: 'Skydive desk',
    activities: ['parachute-tandem', 'parachute-solo'],
  },
];

/** The desks in a place. */
export function desksIn(place: string): readonly ActivityDeskDef[] {
  return ACTIVITY_DESKS.filter((desk) => desk.place === place);
}
