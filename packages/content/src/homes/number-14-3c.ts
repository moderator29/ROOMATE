/**
 * Flat 3C, Number 14: the Night Nurse's, across the landing from 3B.
 *
 * Film 1 steps inside it once, so it has to read as somebody else's life
 * at a glance, and never as 3B again: a home kept by a person who works
 * nights. Warm lamps in the day because the blackout curtains are drawn,
 * a big armchair with a throw where she drinks tea at noon, scrubs on the
 * coat stand, the first-aid case on the console, a tidy kitchen run, the
 * bed made. And on the sideboard, the joke: a row of spare lamps, because
 * she has lent 3B one a month since they moved in.
 *
 * Laid out for the interior kit's camera as every home is
 * (`homes/build.ts`): north and west full height, south and east cut to a
 * lip, the front door in the south wall onto the landing.
 */

import { cutHome } from '../furniture/cutToSize.js';
import { DOORWAY_M } from '../interior/ways.js';
import type { InteriorDef, InteriorRoomDef } from '../apartment/types.js';
import { assemble, type Piece } from '../city/shopfit.js';
import { ceilingLights } from './fittings.js';

const WIDTH = 6.2;
const DEPTH = 5.0;
/** The front door, on the landing side, and where a visitor stands inside it. */
export const FLAT_3C_DOOR = { x: 4.9, z: 4.45 } as const;

const ROOMS: readonly InteriorRoomDef[] = [
  { id: 'living', name: 'Living', x: [0, 3.9], z: [0, DEPTH], floor: 'board', surface: 'walnut' },
  { id: 'bedroom', name: 'Bedroom', x: [3.9, WIDTH], z: [0, 2.7], floor: 'board' },
  { id: 'hall', name: 'Hall', x: [3.9, WIDTH], z: [2.7, DEPTH], floor: 'board' },
];

const SHELF = 0.84;

const PIECES: readonly Piece[] = [
  /* The kitchen run on the north wall: small, spotless, one mug out. */
  { id: 'fridge', kind: 'fridge', x: 0.45, z: 0.36, w: 0.62, d: 0.62, h: 1.8, solid: true },
  { id: 'counter', kind: 'counter', x: 1.55, z: 0.33, w: 1.5, d: 0.6, h: 0.92, solid: true },
  { id: 'sink', kind: 'sink', x: 1.3, z: 0.33, w: 0.5, d: 0.46, h: 0.94 },
  { id: 'cooker', kind: 'cooker', x: 2.6, z: 0.33, w: 0.6, d: 0.6, h: 0.92, solid: true },
  { id: 'kettle', kind: 'kettle', x: 1.85, z: 0.3, w: 0.2, d: 0.2, h: 0.26, el: 0.92 },
  { id: 'mug-counter', kind: 'mug', x: 2.05, z: 0.4, w: 0.11, d: 0.11, h: 0.1, el: 0.92 },
  { id: 'jars', kind: 'bottle', x: 1.6, z: 0.18, w: 0.1, d: 0.1, h: 0.22, el: 0.92 },
  { id: 'shelf-kitchen', kind: 'wall-shelf', x: 1.7, z: 0.13, w: 1.2, d: 0.22, h: 0.04, el: 1.55 },
  { id: 'bowls-shelf', kind: 'bowl', x: 1.4, z: 0.15, w: 0.24, d: 0.2, h: 0.1, el: 1.59 },
  { id: 'clock', kind: 'clock', x: 3.2, z: 0.1, w: 0.34, d: 0.05, h: 0.34, el: 1.75 },

  /* The window, its blackout curtains drawn at noon. */
  { id: 'window-living', kind: 'glazing', x: 3.3, z: 0, w: 1.1, d: 0.2, h: 1.2, el: 0.95 },
  { id: 'curtains', kind: 'curtains', x: 3.3, z: 0.12, w: 1.5, d: 0.1, h: 2.4, el: 0.08 },

  /* Her corner: the armchair, a throw, a reading lamp, tea on a side table. */
  { id: 'rug', kind: 'rug', x: 1.9, z: 2.9, w: 2.4, d: 1.8, h: 0.01 },
  {
    id: 'armchair',
    kind: 'armchair',
    x: 0.75,
    z: 2.6,
    w: 0.8,
    d: 0.8,
    h: 0.85,
    rot: 90,
    solid: true,
  },
  { id: 'throw', kind: 'throw', x: 0.7, z: 2.6, w: 0.5, d: 0.8, h: 0.4, rot: 90 },
  { id: 'floor-lamp', kind: 'floor-lamp', x: 0.4, z: 1.85, w: 0.4, d: 0.4, h: 1.6 },
  { id: 'side-table', kind: 'side-table', x: 0.6, z: 3.45, w: 0.42, d: 0.42, h: 0.55, solid: true },
  { id: 'mug-tea', kind: 'mug', x: 0.6, z: 3.45, w: 0.11, d: 0.11, h: 0.1, el: 0.55 },
  { id: 'books-tea', kind: 'books', x: 0.66, z: 3.36, w: 0.24, d: 0.18, h: 0.05, el: 0.55 },
  {
    id: 'coffee-table',
    kind: 'coffee-table',
    x: 2.0,
    z: 2.9,
    w: 0.9,
    d: 0.55,
    h: 0.4,
    solid: true,
  },
  { id: 'plant', kind: 'potted-tree', x: 3.55, z: 1.1, w: 0.5, d: 0.5, h: 1.6, solid: true },

  /* The joke: a sideboard on the west wall with a row of spare lamps. */
  {
    id: 'sideboard',
    kind: 'sideboard',
    x: 0.24,
    z: 4.3,
    w: 1.3,
    d: 0.42,
    h: SHELF,
    rot: 90,
    solid: true,
  },
  {
    id: 'lamp-spare-1',
    kind: 'table-lamp',
    x: 0.24,
    z: 3.82,
    w: 0.22,
    d: 0.22,
    h: 0.38,
    el: SHELF,
  },
  {
    id: 'lamp-spare-2',
    kind: 'table-lamp',
    x: 0.24,
    z: 4.14,
    w: 0.22,
    d: 0.22,
    h: 0.38,
    el: SHELF,
  },
  {
    id: 'lamp-spare-3',
    kind: 'table-lamp',
    x: 0.24,
    z: 4.46,
    w: 0.22,
    d: 0.22,
    h: 0.38,
    el: SHELF,
  },
  {
    id: 'lamp-spare-4',
    kind: 'table-lamp',
    x: 0.24,
    z: 4.78,
    w: 0.22,
    d: 0.22,
    h: 0.38,
    el: SHELF,
  },
  {
    id: 'picture-west',
    kind: 'picture',
    x: 0.12,
    z: 2.6,
    w: 0.6,
    d: 0.04,
    h: 0.45,
    el: 1.4,
    rot: 90,
  },

  /* The bedroom: the bed made, the mask on the pillow side, blackout again. */
  {
    id: 'bed',
    kind: 'bed',
    x: 5.15,
    z: 1.15,
    w: 1.4,
    d: 2.0,
    h: 0.55,
    solid: true,
    room: 'bedroom',
  },
  {
    id: 'bedside',
    kind: 'side-table',
    x: 4.2,
    z: 0.35,
    w: 0.4,
    d: 0.4,
    h: 0.5,
    solid: true,
    room: 'bedroom',
  },
  {
    id: 'lamp-bed',
    kind: 'table-lamp',
    x: 4.2,
    z: 0.35,
    w: 0.22,
    d: 0.22,
    h: 0.36,
    el: 0.5,
    room: 'bedroom',
  },
  {
    id: 'window-bed',
    kind: 'glazing',
    x: 5.2,
    z: 0,
    w: 1.0,
    d: 0.2,
    h: 0.85,
    el: 1.25,
    room: 'bedroom',
  },
  {
    id: 'curtains-bed',
    kind: 'curtains',
    x: 5.2,
    z: 0.12,
    w: 1.3,
    d: 0.1,
    h: 1.4,
    el: 1.0,
    room: 'bedroom',
  },
  { id: 'slippers', kind: 'slippers', x: 5.4, z: 2.3, w: 0.34, d: 0.26, h: 0.09, room: 'bedroom' },

  /* The hall: scrubs on the stand, the first-aid case, shoes by the door. */
  {
    id: 'coat-stand',
    kind: 'coat-stand',
    x: 5.85,
    z: 4.55,
    w: 0.45,
    d: 0.45,
    h: 1.8,
    room: 'hall',
  },
  {
    id: 'console',
    kind: 'sideboard',
    x: 5.95,
    z: 3.4,
    w: 0.9,
    d: 0.36,
    h: 0.78,
    rot: 270,
    solid: true,
    room: 'hall',
  },
  {
    id: 'first-aid',
    kind: 'first-aid-case',
    x: 5.95,
    z: 3.3,
    w: 0.36,
    d: 0.24,
    h: 0.2,
    el: 0.78,
    room: 'hall',
  },
  {
    id: 'key-bowl',
    kind: 'bowl',
    x: 5.95,
    z: 3.65,
    w: 0.18,
    d: 0.18,
    h: 0.07,
    el: 0.78,
    room: 'hall',
  },
  { id: 'shoes', kind: 'slippers', x: 4.25, z: 4.6, w: 0.34, d: 0.26, h: 0.1, room: 'hall' },
  { id: 'mat-in', kind: 'rug', x: FLAT_3C_DOOR.x, z: 4.45, w: 1.0, d: 0.6, h: 0.01, room: 'hall' },
];

export const FLAT_3C: InteriorDef = {
  id: 'number-14-3c',
  name: 'Flat 3C',
  style: 'modern-home',
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: [
    { id: 'north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.2 },
    { id: 'west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.2 },
    {
      id: 'south',
      from: [0, DEPTH],
      to: [WIDTH, DEPTH],
      kind: 'exterior',
      thickness: 0.2,
      openings: [{ at: FLAT_3C_DOOR.x, width: DOORWAY_M.front }],
    },
    { id: 'east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.2 },
    {
      id: 'bedroom-west',
      from: [3.9, 0],
      to: [3.9, 2.7],
      kind: 'partition',
      thickness: 0.12,
    },
    {
      id: 'bedroom-south',
      from: [3.9, 2.7],
      to: [WIDTH, 2.7],
      kind: 'low',
      thickness: 0.12,
      openings: [{ at: 1.2, width: DOORWAY_M.inner }],
    },
  ],
  objects: cutHome([
    ...assemble('number-14-3c', 'living', PIECES),
    ...ceilingLights(ROOMS),
    {
      id: 'door-front',
      kind: 'door',
      room: 'hall',
      x: FLAT_3C_DOOR.x,
      z: DEPTH - 0.08,
      width: 0.1,
      depth: DOORWAY_M.frontLeaf,
      height: 2.1,
      rotation: 90,
      solid: true,
    },
  ]),
  spawnPoints: [{ x: FLAT_3C_DOOR.x, z: FLAT_3C_DOOR.z }],
};
