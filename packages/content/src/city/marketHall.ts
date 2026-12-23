/**
 * The market hall on Market Row, entered by its street door (CITY-131: a
 * door that does nothing is a broken promise).
 *
 * The shell: a long single-storey hall, stone floor, full-height back and
 * west walls for the fixed camera, low front and east walls cut to a lip,
 * the street door in the middle of the front, and the hall's one counter,
 * where the market's stock is sold exactly as it is at the kerb (the place
 * carries the venue, and a shop's counter is found by kind). Everything
 * else in the hall, the stalls and their goods, is Lane G's dressing in
 * `marketHallDressing.ts`.
 */

import { frontWindows } from '../interior/frontWindows.js';
import type { InteriorDef, InteriorObjectDef, WallDef } from '../apartment/types.js';
import { cutToSize } from '../furniture/cutToSize.js';
import { marketHallDressing } from './marketHallDressing.js';

/** The plan, in metres: the place's own footprint in `places.ts`. */
const MARKET_HALL_SIZE = { width: 24, depth: 14 } as const;
const W = MARKET_HALL_SIZE.width;
const D = MARKET_HALL_SIZE.depth;
/** Metres: high enough for lamps over a stall's awning. */
export const MARKET_HALL_CEILING = 4.4;
/** Where the street door sits along the front wall, and its width. */
const DOOR_AT = W / 2;
const DOOR_WIDTH = 2;

/** The door object's id: the street portals hang on it. */
export const MARKET_HALL_DOOR_ID = 'market-hall-door-street';

const WALLS: readonly WallDef[] = [
  { id: 'market-north', from: [0, 0], to: [W, 0], kind: 'exterior', thickness: 0.25 },
  { id: 'market-west', from: [0, 0], to: [0, D], kind: 'exterior', thickness: 0.25 },
  {
    id: 'market-south',
    from: [0, D],
    to: [W, D],
    kind: 'exterior',
    thickness: 0.25,
    openings: [{ at: DOOR_AT, width: DOOR_WIDTH }],
  },
  { id: 'market-east', from: [W, 0], to: [W, D], kind: 'exterior', thickness: 0.25 },
];

const FITTINGS: readonly InteriorObjectDef[] = [
  {
    /* The hall's counter, against the back wall, facing the door. */
    id: 'market-hall-counter',
    kind: 'counter',
    room: 'hall',
    x: DOOR_AT,
    z: 1.4,
    width: 4.4,
    depth: 1.0,
    height: 0.95,
    rotation: 0,
    solid: true,
    interactAt: { x: DOOR_AT, z: 2.7, facing: 180 },
  },
  {
    id: 'market-hall-sign',
    kind: 'sign',
    room: 'hall',
    /* Beside the board over the counter, which hangs before the wall's middle. */
    x: 8.9,
    z: 0.16,
    width: 3.2,
    depth: 0.06,
    height: 0.5,
    elevation: 2.4,
    rotation: 0,
    solid: false,
  },
  {
    /* The way back out, with somewhere to stand to use it. */
    id: MARKET_HALL_DOOR_ID,
    kind: 'door',
    room: 'hall',
    x: DOOR_AT,
    z: D - 0.16,
    width: 0.12,
    depth: DOOR_WIDTH - 0.05,
    height: 2.4,
    rotation: 90,
    solid: false,
    interactAt: { x: DOOR_AT, z: D - 1.4, facing: 0 },
  },
];

/** A market's: from the hip to well over his head. */
const BIG_WINDOW = { width: 2.6, height: 2.2, sill: 0.95 } as const;

export const MARKET_HALL_INTERIOR: InteriorDef = {
  id: 'market-hall',
  name: 'Market hall',
  style: 'hall',
  ceiling: MARKET_HALL_CEILING,
  paint: { wall: '#e6c79a', ceiling: '#5b6f68' },
  width: W,
  depth: D,
  cellSize: 0.25,
  rooms: [
    {
      id: 'hall',
      name: 'The hall',
      x: [0, W],
      z: [0, D],
      floor: 'stone',
      surface: 'flagstone',
      warmth: 'warm',
    },
  ],
  walls: WALLS,
  objects: cutToSize([
    ...FITTINGS,
    ...marketHallDressing(),
    ...frontWindows('market', 'hall', { z: D }, [4, 8, 16, 20], BIG_WINDOW),
    ...frontWindows('market', 'hall', { x: W }, [3, 10.4], BIG_WINDOW),
  ]),
  /* Just inside the door, looking up the hall. */
  spawnPoints: [{ x: DOOR_AT, z: D - 1.8 }],
};
