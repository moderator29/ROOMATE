/**
 * Number 9, Fern Close: the Landlord's own house. He lives here, alone and
 * tidy, and leaves it for the office and for a flat only when he has a
 * reason (`routine.ts`).
 *
 * A one-storey house in the cosy-family style: a living room with his
 * armchair, the television and the desk where the rent ledger lives; a
 * kitchen with a table for two he never fills; a bedroom; a bathroom. His
 * places to be (`staff` spots) are where the routine puts him, standing,
 * so he is never drawn perched on a chair.
 */

import { DOORWAY_M } from '../interior/ways.js';
import type { InteriorDef, InteriorRoomDef } from '../apartment/types.js';
import type { Piece } from '../city/shopfit.js';
import { groundFloor, room } from '../homes/build.js';
import { ceilingLights } from '../homes/fittings.js';
import { litHome } from '../homes/homeEvening.js';

const WIDTH = 10;
const DEPTH = 8;
/** Where the bedrooms end and the living rooms begin. */
const SPLIT = 3.6;
/** The kitchen's west wall. */
const KITCHEN_X = 6;

const ROOMS: readonly InteriorRoomDef[] = [
  room('landlord-living', 'Living room', [0, KITCHEN_X], [SPLIT, DEPTH], 'board'),
  room('landlord-kitchen', 'Kitchen', [KITCHEN_X, WIDTH], [SPLIT, DEPTH], 'tile'),
  room('landlord-bedroom', 'Bedroom', [0, KITCHEN_X], [0, SPLIT], 'board'),
  room('landlord-bathroom', 'Bathroom', [KITCHEN_X, WIDTH], [0, SPLIT], 'tile'),
];

/** Where the routine stands him: by the ledger, at the kettle, by his bed. */
export const LANDLORD_HOME_SPOTS = {
  ledger: 'landlord-spot-ledger',
  kitchen: 'landlord-spot-kitchen',
  bedroom: 'landlord-spot-bedroom',
} as const;

const LIVING: readonly Piece[] = [
  {
    id: 'landlord-sofa',
    kind: 'sofa',
    x: 3.0,
    z: 7.25,
    w: 2.0,
    d: 0.85,
    h: 0.78,
    rot: 180,
    solid: true,
  },
  {
    id: 'landlord-coffee-table',
    kind: 'coffee-table',
    x: 3.0,
    z: 6.0,
    w: 1.0,
    d: 0.55,
    h: 0.4,
    solid: true,
  },
  { id: 'landlord-rug', kind: 'rug', x: 3.0, z: 6.0, w: 2.4, d: 1.7, h: 0.01 },
  {
    id: 'landlord-tv-stand',
    kind: 'tv-stand',
    x: 3.0,
    z: 3.85,
    w: 1.6,
    d: 0.4,
    h: 0.5,
    solid: true,
  },
  { id: 'landlord-tv', kind: 'tv', x: 3.0, z: 3.85, w: 1.2, d: 0.1, h: 0.7, el: 0.5 },
  {
    id: 'landlord-armchair',
    kind: 'armchair',
    x: 1.0,
    z: 5.4,
    w: 0.85,
    d: 0.85,
    h: 0.9,
    rot: 90,
    solid: true,
  },
  {
    id: 'landlord-bookcase',
    kind: 'bookcase',
    x: 0.35,
    z: 4.5,
    w: 1.0,
    d: 0.35,
    h: 1.9,
    rot: 90,
    solid: true,
  },
  { id: 'landlord-desk', kind: 'desk', x: 5.0, z: 4.1, w: 1.2, d: 0.6, h: 0.75, solid: true },
  { id: 'landlord-ledger', kind: 'books', x: 4.8, z: 4.05, w: 0.3, d: 0.22, h: 0.06, el: 0.75 },
  {
    id: 'landlord-desk-lamp',
    kind: 'table-lamp',
    x: 5.4,
    z: 4.0,
    w: 0.2,
    d: 0.2,
    h: 0.4,
    el: 0.75,
  },
  {
    id: LANDLORD_HOME_SPOTS.ledger,
    kind: 'staff',
    x: 5.0,
    z: 4.85,
    w: 0.6,
    d: 0.6,
    h: 1.3,
    rot: 180,
  },
  {
    id: 'landlord-floor-lamp',
    kind: 'floor-lamp',
    x: 5.55,
    z: 7.45,
    w: 0.35,
    d: 0.35,
    h: 1.6,
    solid: true,
  },
  { id: 'landlord-plant', kind: 'plant', x: 0.45, z: 7.45, w: 0.45, d: 0.45, h: 1.0, solid: true },
  {
    id: 'landlord-picture',
    kind: 'picture',
    x: 0.12,
    z: 6.4,
    w: 0.9,
    d: 0.04,
    h: 0.6,
    rot: 90,
    el: 1.3,
  },
];

const KITCHEN: readonly Piece[] = [
  {
    id: 'landlord-counter',
    kind: 'counter',
    x: 9.65,
    z: 5.7,
    w: 2.8,
    d: 0.6,
    h: 0.92,
    rot: 270,
    solid: true,
    room: 'landlord-kitchen',
  },
  {
    id: 'landlord-cooker',
    kind: 'cooker',
    x: 9.65,
    z: 4.0,
    w: 0.6,
    d: 0.6,
    h: 0.92,
    rot: 270,
    solid: true,
    room: 'landlord-kitchen',
  },
  {
    id: 'landlord-fridge',
    kind: 'fridge',
    x: 9.6,
    z: 7.5,
    w: 0.7,
    d: 0.7,
    h: 1.8,
    rot: 270,
    solid: true,
    room: 'landlord-kitchen',
  },
  {
    id: 'landlord-kettle',
    kind: 'kettle',
    x: 9.7,
    z: 6.6,
    w: 0.2,
    d: 0.2,
    h: 0.25,
    el: 0.92,
    room: 'landlord-kitchen',
  },
  {
    id: 'landlord-table',
    kind: 'table',
    x: 7.6,
    z: 5.8,
    w: 1.2,
    d: 0.8,
    h: 0.75,
    solid: true,
    room: 'landlord-kitchen',
  },
  { kind: 'chair', x: 7.6, z: 4.95, w: 0.5, d: 0.5, h: 0.9, solid: true, room: 'landlord-kitchen' },
  {
    kind: 'chair',
    x: 7.6,
    z: 6.65,
    w: 0.5,
    d: 0.5,
    h: 0.9,
    rot: 180,
    solid: true,
    room: 'landlord-kitchen',
  },
  {
    id: LANDLORD_HOME_SPOTS.kitchen,
    kind: 'staff',
    x: 8.9,
    z: 6.6,
    w: 0.6,
    d: 0.6,
    h: 1.3,
    rot: 90,
    room: 'landlord-kitchen',
  },
];

const BEDROOM: readonly Piece[] = [
  {
    id: 'landlord-bed',
    kind: 'bed',
    x: 3.0,
    z: 1.2,
    w: 1.6,
    d: 2.1,
    h: 0.6,
    solid: true,
    room: 'landlord-bedroom',
  },
  {
    id: 'landlord-bedside',
    kind: 'side-table',
    x: 1.95,
    z: 0.45,
    w: 0.4,
    d: 0.4,
    h: 0.5,
    solid: true,
    room: 'landlord-bedroom',
  },
  {
    id: 'landlord-bedside-lamp',
    kind: 'table-lamp',
    x: 1.95,
    z: 0.45,
    w: 0.2,
    d: 0.2,
    h: 0.35,
    el: 0.5,
    room: 'landlord-bedroom',
  },
  {
    id: 'landlord-wardrobe',
    kind: 'wardrobe',
    x: 0.45,
    z: 1.6,
    w: 1.2,
    d: 0.6,
    h: 2.0,
    rot: 90,
    solid: true,
    room: 'landlord-bedroom',
  },
  {
    id: LANDLORD_HOME_SPOTS.bedroom,
    kind: 'staff',
    x: 4.4,
    z: 1.2,
    w: 0.6,
    d: 0.6,
    h: 1.3,
    rot: 270,
    room: 'landlord-bedroom',
  },
];

const BATHROOM: readonly Piece[] = [
  {
    id: 'landlord-shower',
    kind: 'shower',
    x: 9.4,
    z: 0.6,
    w: 1.0,
    d: 1.0,
    h: 2.1,
    solid: true,
    room: 'landlord-bathroom',
  },
  {
    id: 'landlord-toilet',
    kind: 'toilet',
    x: 7.0,
    z: 0.45,
    w: 0.4,
    d: 0.65,
    h: 0.8,
    solid: true,
    room: 'landlord-bathroom',
  },
  {
    id: 'landlord-basin',
    kind: 'basin',
    x: 8.2,
    z: 0.35,
    w: 0.55,
    d: 0.45,
    h: 0.85,
    solid: true,
    room: 'landlord-bathroom',
  },
  {
    id: 'landlord-mirror',
    kind: 'mirror',
    x: 8.2,
    z: 0.12,
    w: 0.5,
    d: 0.03,
    h: 0.6,
    el: 1.3,
    room: 'landlord-bathroom',
  },
];

const FLOOR = groundFloor({
  id: 'landlord-home',
  name: 'Number 9, Fern Close',
  style: 'cosy-family',
  width: WIDTH,
  depth: DEPTH,
  rooms: ROOMS,
  pieces: [...LIVING, ...KITCHEN, ...BEDROOM, ...BATHROOM],
  spawn: { x: 1.4, z: DEPTH - 1.3 },
  shell: {
    prefix: 'landlord-home',
    doorAt: 1.4,
    doorWidth: DOORWAY_M.front,
    inner: [
      {
        id: 'landlord-home-hall',
        from: [0, SPLIT],
        to: [WIDTH, SPLIT],
        kind: 'partition',
        thickness: 0.12,
        openings: [
          { at: 1.2, width: DOORWAY_M.inner },
          { at: 8.6, width: DOORWAY_M.inner },
        ],
      },
      {
        id: 'landlord-home-bath',
        from: [KITCHEN_X, 0],
        to: [KITCHEN_X, SPLIT],
        kind: 'partition',
        thickness: 0.12,
      },
      {
        id: 'landlord-home-kitchen',
        from: [KITCHEN_X, SPLIT],
        to: [KITCHEN_X, DEPTH],
        kind: 'low',
        thickness: 0.12,
        openings: [{ at: 2.2, width: 1.6 }],
      },
    ],
  },
});

export const LANDLORD_HOME: InteriorDef = litHome({
  ...FLOOR,
  /* Walnut, brass and brick-red curtains: bought once, with somebody's deposit. */
  style: 'hotel',
  ownLight: true,
  solidRooms: true,
  objects: [...FLOOR.objects, ...ceilingLights(ROOMS)],
});

/** Just inside the front door, looking into the living room. */
export const LANDLORD_HOME_DOOR = { x: 1.4, z: DEPTH - 1.3 } as const;
