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

type Where = Pick<ResidentSpotDef, 'along' | 'out' | 'face'> & { readonly holds?: number };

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
  /* Number 14 and the corner it stands on. */
  street('fourteen-step', HOME_BUILDING, 'home', -18.3, 18.9, {
    along: 1.7,
    out: 0.2,
    face: 'left',
  }),
  street('fourteen-door', HOME_BUILDING, 'home', -18.3, 18.9, {
    along: -2.2,
    out: -0.1,
    face: 'in',
  }),
  street('fourteen-corner', HOME_BUILDING, 'home', -18.3, 18.9, {
    along: 4.6,
    out: -0.2,
    face: 'out',
    holds: 2,
  }),
  street('corner-bench', SEED_DISTRICT, 'green', -8.2, 17.8, { face: 'kept' }),
  street('crate-bench', SEED_DISTRICT, 'green', -8.2, 8.2, { face: 'kept' }),
  street('crate-steps', SEED_DISTRICT, 'transport', -12, 19, { face: 'kept', holds: 2 }),
  /* The parade west of it. */
  street('late-window', CORNER_SHOP, 'browse', -29.9, 18.6, { face: 'in' }),
  street('late-counter', CORNER_SHOP, 'market', -32.1, 18.9, { face: 'in' }),
  street('late-bench', SEED_DISTRICT, 'green', -34.2, 17.8, { face: 'kept' }),
  street('thread-rail', CLOTHING_STALL, 'market', -41.2, 18.9, { face: 'in' }),
  /* The grocer's side street and the works corner opposite. */
  street('crate-counter', GROCER, 'market', -7, 0, { face: 'in' }),
  street('bucket-counter', HARDWARE_STALL, 'market', 7, 0, { face: 'in' }),
  street('works-lamp', SEED_DISTRICT, 'transport', 12, 19, { along: 2, out: 0, face: 'in' }),
  /* The hall's end of the Row. */
  street('hall-coffee', MARKET_BUILDING, 'market', 37.9, 18.8, { face: 'in' }),
  street('hall-produce', MARKET_BUILDING, 'market', 31.9, 18.8, { face: 'in' }),
  street('hall-bench', SEED_DISTRICT, 'green', 53.8, 17.8, { face: 'kept' }),
  street('long-window', SHOWROOM, 'browse', 43.1, -18.6, { face: 'in' }),
  /* Fairlight Square, from its east pavement. */
  street('square-bench', SQUARE_BLOCK, 'green', -70.2, 8.2, { face: 'kept' }),
  street('square-gate', SQUARE_BLOCK, 'green', -70.2, -17.8, {
    along: 2.2,
    out: 0,
    face: 'kept',
  }),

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

export const RESIDENT_TRAVEL = {
  /** The pace the timetable allows for, metres a second. Slower than they walk, so they can stop. */
  paceMetresPerSecond: 1.12,
  /** City blocks, so walked round: this times the distance by streets, and the crossings. */
  detour: 1.12,
  extraMetres: 14,
  /** The ride to another district, sim minutes. */
  rideMinutes: 25,
  /** Nobody goes anywhere for less than this. */
  leastStayMinutes: 20,
} as const;
