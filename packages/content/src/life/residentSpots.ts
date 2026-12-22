/**
 * Where the residents of Market Row spend their week: benches, doorsteps,
 * windows, counters and the insides behind them. One row per spot; the
 * shape is `ResidentSpotDef`.
 */

import {
  CLOTHING_STALL,
  CORNER_SHOP,
  FORKYARD_PLACE,
  GLASSWHARF,
  GROCER,
  HARDWARE_STALL,
  HOME_BUILDING,
  HOSPITAL,
  MARKET_BUILDING,
  SEED_DISTRICT,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
} from '../city/places.js';
import type { StopKind } from '../city/crowd.js';
import type { ResidentSpotDef } from './residentTypes.js';

type Where = Pick<ResidentSpotDef, 'along' | 'out' | 'face' | 'lit'> & { readonly holds?: number };

/** Out on the pavement. */
function street(
  id: string,
  place: string,
  by: StopKind,
  x: number,
  z: number,
  where: Where,
): ResidentSpotDef {
  return { id, place, indoors: false, by, near: { x, z }, holds: 1, ...where };
}

/** Through a door: they walk up to it and in, a pace past the step. */
function inside(
  id: string,
  place: string,
  by: StopKind | null,
  x: number,
  z: number,
  holds: number,
): ResidentSpotDef {
  return {
    id,
    place,
    indoors: true,
    by,
    near: { x, z },
    ...(by === null ? {} : { out: -1 }),
    face: 'in',
    holds,
  };
}

/** In another district, by way of the stop they catch it from. */
function away(id: string, place: string, holds: number): ResidentSpotDef {
  return {
    id,
    place,
    indoors: true,
    away: true,
    by: 'transport',
    near: { x: -12, z: 19 },
    face: 'out',
    holds,
  };
}

export const RESIDENT_SPOTS: readonly ResidentSpotDef[] = [
  /* The Green Crate's corner: its step, its counter and its terrace. */
  street('crate-step', GROCER, 'market', -7, 0, { along: 2.6, out: 0.2, face: 'left' }),
  street('crate-counter', GROCER, 'market', -7, 0, { face: 'in', lit: true }),
  street('crate-chair-near', GROCER, 'cafe', -8.2, -1.6, { face: 'kept' }),
  street('crate-chair-far', GROCER, 'cafe', -8.2, -2.8, { face: 'kept' }),
  street('crate-chair-nap', GROCER, 'cafe', -8.2, -3.7, { face: 'kept' }),
  /* The works corner, across from it. */
  street('bucket-counter', HARDWARE_STALL, 'market', 7, 0, { face: 'in', lit: true }),
  street('bucket-chair-near', HARDWARE_STALL, 'cafe', 8.2, -1.6, { face: 'kept' }),
  street('bucket-chair-far', HARDWARE_STALL, 'cafe', 8.2, -3.7, { face: 'kept' }),
  street('works-lamp', SEED_DISTRICT, 'transport', 12, 19, { along: 2, face: 'in', lit: true }),
  /* Number 14 and the parade west of it. */
  street('fourteen-step', HOME_BUILDING, 'home', -18.3, 18.9, {
    along: 0.6,
    out: 0.2,
    face: 'left',
  }),
  street('fourteen-door', HOME_BUILDING, 'home', -18.3, 18.9, {
    along: -3.4,
    out: 0.1,
    face: 'in',
  }),
  street('crate-steps', SEED_DISTRICT, 'transport', -12, 19, { face: 'kept', lit: true }),
  street('late-window', CORNER_SHOP, 'browse', -29.9, 18.6, { out: 0.3, face: 'in', lit: true }),
  street('late-counter', CORNER_SHOP, 'market', -32.1, 18.9, { face: 'in', lit: true }),
  street('parade-chair', SEED_DISTRICT, 'cafe', -38.4, 17.8, { face: 'kept' }),
  street('thread-rail', CLOTHING_STALL, 'market', -41.2, 18.9, { face: 'in' }),
  street('south-bench', SEED_DISTRICT, 'green', -24.4, 33.1, { face: 'kept' }),
  /* The hall's end of the Row. */
  street('hall-coffee', MARKET_BUILDING, 'market', 37.9, 18.8, { face: 'in', lit: true }),
  street('hall-produce', MARKET_BUILDING, 'market', 31.9, 18.8, { face: 'in', lit: true }),
  street('long-chair', SEED_DISTRICT, 'cafe', 25.4, -17.8, { face: 'kept' }),
  street('long-window', SHOWROOM, 'browse', 47.5, -18.6, {
    along: -1,
    out: 0.3,
    face: 'in',
    lit: true,
  }),
  /* Fairlight Square. */
  street('square-bench', SQUARE_BLOCK, 'green', -88, 4.2, { face: 'kept' }),
  { ...street('square-gate', SQUARE_BLOCK, 'green', -70.2, 4, { face: 'kept' }), by: null },

  /* Behind doors. */
  inside('in-fourteen', HOME_BUILDING, 'home', -18.3, 18.9, 6),
  inside('in-flats-west', SEED_DISTRICT, 'home', -31.9, -18.9, 6),
  inside('in-flats-east', SEED_DISTRICT, 'home', 13.9, -18.9, 6),
  inside('in-late-shelf', CORNER_SHOP, 'market', -32.1, 18.9, 3),
  inside('in-crate', GROCER, 'market', -7, 0, 3),
  inside('in-hall', MARKET_BUILDING, 'market', 43.9, 18.9, 5),
  inside('in-long-room', SHOWROOM, 'errand', 45.3, -18.9, 3),
  inside('in-mend', HOSPITAL, null, -36.2, -34, 3),
  inside('in-long-night', SOCIAL_VENUE, null, -98, 17.6, 5),
  away('at-plaza', GLASSWHARF, 5),
  away('at-forkyard', FORKYARD_PLACE, 5),
];

/** In winter it is full night from here to here, hours: the light runs ahead of the clock. */
export const RESIDENT_DARK = { from: 18.75, to: 7 } as const;

export const RESIDENT_TRAVEL = {
  /** The pace the timetable allows for, metres a second. Slower than they walk, so they can stop. */
  paceMetresPerSecond: 1.12,
  /** City blocks, so walked round: this times the distance by streets, and the crossings. */
  detour: 1.12,
  extraMetres: 19,
  /** The ride to another district, sim minutes. */
  rideMinutes: 25,
  /** Nobody goes anywhere for less than this. */
  leastStayMinutes: 20,
} as const;

/** The seat of a café chair (`world/frontage`), metres before the frontage's own scale. */
export const TERRACE_CHAIR_SEAT_M = 0.46;
