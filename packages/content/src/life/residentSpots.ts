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
  HOME_LOT,
  HOSPITAL,
  HOSPITAL_LOT,
  MARKET_BUILDING,
  MARKET_LOT,
  SEED_DISTRICT,
  SHOP_LOTS,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
} from '../city/places.js';
import type { StopKind } from '../city/crowd.js';
import type { ResidentSpotDef } from './residentTypes.js';

type Where = Pick<ResidentSpotDef, 'along' | 'out' | 'face' | 'lit' | 'on'> & {
  readonly holds?: number;
};
interface Point {
  readonly x: number;
  readonly z: number;
}

/** A point on or by a building, in metres from the middle of its lot. */
function off(lot: Point, x: number, z: number): Point {
  return { x: lot.x + x, z: lot.z + z };
}

/** From a lot's middle to the pavement a pace outside its door, on the Row and on the side street. */
const FRONT = 7.4;
const SIDE = 7.5;
/** And to the café chairs against the glass there. */
const FRONT_CHAIR = 6.3;
const SIDE_CHAIR = 6.3;

const L = SHOP_LOTS;

/** Out on the pavement. */
function street(
  id: string,
  place: string,
  by: StopKind,
  near: Point,
  where: Where,
): ResidentSpotDef {
  return { id, place, indoors: false, by, near, holds: 1, ...where };
}

/** Through a door: they walk up to it and in, a pace past the step. */
function inside(
  id: string,
  place: string,
  by: StopKind | null,
  near: Point,
  holds: number,
  on?: string,
): ResidentSpotDef {
  return {
    id,
    place,
    indoors: true,
    by,
    near,
    ...(by === null ? {} : { out: -1 }),
    ...(on === undefined ? {} : { on }),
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
    near: CRATE_STOP,
    face: 'out',
    holds,
  };
}

/* Things of the street's own, which no shop owns: stops, benches, plain doors. */
const CRATE_STOP: Point = { x: -12, z: 19 };
const WORKS_STOP: Point = { x: 12, z: 19 };
const SOUTH_BENCH: Point = { x: -24.4, z: 33.1 };
const FLATS_WEST: Point = { x: -31.9, z: -18.9 };
const FLATS_EAST: Point = { x: 13.9, z: -18.9 };
const LONG_TERRACE: Point = { x: 25.4, z: -17.8 };

export const RESIDENT_SPOTS: readonly ResidentSpotDef[] = [
  /* The Green Crate's corner: its step, its counter and its terrace. */
  street('crate-step', GROCER, 'market', off(L.grocer, 6.3, 7.2), {
    on: 'door-green-crate',
    /* Clear of the sign, the bin and the bollards, and in sight from the crossing. */
    along: 7.2,
    out: -1.15,
    face: 'left',
  }),
  street('crate-counter', GROCER, 'market', off(L.grocer, SIDE, 0), {
    on: 'door-green-crate',
    face: 'in',
    lit: true,
  }),
  street('crate-chair-near', GROCER, 'cafe', off(L.grocer, SIDE_CHAIR, -1.6), { face: 'kept' }),
  street('crate-chair-far', GROCER, 'cafe', off(L.grocer, SIDE_CHAIR, -2.8), { face: 'kept' }),
  street('crate-chair-nap', GROCER, 'cafe', off(L.grocer, SIDE_CHAIR, -3.7), { face: 'kept' }),
  /* The works corner, across from it. */
  street('bucket-counter', HARDWARE_STALL, 'market', off(L.hardwareStall, -SIDE, 0), {
    on: 'door-nail-and-bucket',
    face: 'in',
    lit: true,
  }),
  street('bucket-chair-near', HARDWARE_STALL, 'cafe', off(L.hardwareStall, -SIDE_CHAIR, -1.6), {
    face: 'kept',
  }),
  street('bucket-chair-far', HARDWARE_STALL, 'cafe', off(L.hardwareStall, -SIDE_CHAIR, -3.7), {
    face: 'kept',
  }),
  street('works-lamp', SEED_DISTRICT, 'transport', WORKS_STOP, {
    along: 2,
    out: 0.9,
    face: 'in',
    lit: true,
  }),
  /* Number 14 and the parade west of it. */
  street('fourteen-step', HOME_BUILDING, 'home', off(HOME_LOT, 0, FRONT), {
    on: 'door-number-14',
    along: 0.6,
    out: 0.2,
    face: 'left',
  }),
  street('fourteen-door', HOME_BUILDING, 'home', off(HOME_LOT, 0, FRONT), {
    on: 'door-number-14',
    along: -3.4,
    out: 0.1,
    face: 'in',
  }),
  street('crate-steps', SEED_DISTRICT, 'transport', CRATE_STOP, { face: 'kept', lit: true }),
  street('late-window', CORNER_SHOP, 'browse', off(L.cornerShop, 2.2, FRONT), {
    on: 'window-late-shelf-left',
    out: 0.3,
    face: 'in',
    lit: true,
  }),
  street('late-counter', CORNER_SHOP, 'market', off(L.cornerShop, 0, FRONT), {
    on: 'door-late-shelf',
    face: 'in',
    lit: true,
  }),
  street('parade-chair', SEED_DISTRICT, 'cafe', off(L.clothingStall, 2.8, FRONT_CHAIR), {
    face: 'kept',
  }),
  street('thread-rail', CLOTHING_STALL, 'market', off(L.clothingStall, 0, FRONT), {
    on: 'door-second-thread',
    face: 'in',
  }),
  street('south-bench', SEED_DISTRICT, 'green', SOUTH_BENCH, { face: 'kept' }),
  /* The hall's end of the Row. */
  street('hall-coffee', MARKET_BUILDING, 'market', off(MARKET_LOT, -6, FRONT), {
    on: 'stall-stall-coffee',
    face: 'in',
    lit: true,
  }),
  street('hall-produce', MARKET_BUILDING, 'market', off(MARKET_LOT, -12, FRONT), {
    on: 'stall-stall-produce',
    face: 'in',
    lit: true,
  }),
  street('long-chair', SEED_DISTRICT, 'cafe', LONG_TERRACE, { face: 'kept' }),
  street('long-window', SHOWROOM, 'browse', off(L.showroom, 2.2, -FRONT), {
    on: 'window-long-room-right',
    along: -1,
    out: 0.3,
    face: 'in',
    lit: true,
  }),
  /* Fairlight Square. */
  street('square-bench', SQUARE_BLOCK, 'green', { x: -88, z: 4.2 }, { face: 'kept' }),
  {
    id: 'square-gate',
    place: SQUARE_BLOCK,
    indoors: false,
    by: null,
    near: { x: -70.2, z: 4 },
    face: 'kept',
    holds: 1,
  },

  /* Behind doors. */
  inside('in-fourteen', HOME_BUILDING, 'home', off(HOME_LOT, 0, FRONT), 6, 'door-number-14'),
  inside('in-flats-west', SEED_DISTRICT, 'home', FLATS_WEST, 6),
  inside('in-flats-east', SEED_DISTRICT, 'home', FLATS_EAST, 6),
  inside('in-late-shelf', CORNER_SHOP, 'market', off(L.cornerShop, 0, FRONT), 3, 'door-late-shelf'),
  inside('in-crate', GROCER, 'market', off(L.grocer, SIDE, 0), 3, 'door-green-crate'),
  inside('in-hall', MARKET_BUILDING, 'market', off(MARKET_LOT, 0, FRONT), 5, 'door-market-hall'),
  inside('in-long-room', SHOWROOM, 'errand', off(L.showroom, 0, -FRONT), 3, 'door-long-room'),
  inside('in-mend', HOSPITAL, null, off(HOSPITAL_LOT, 0, 6.5), 3),
  inside('in-long-night', SOCIAL_VENUE, null, { x: -98, z: 17.6 }, 5),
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
