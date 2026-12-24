/**
 * Number 4, Fern Close, Larkhill: the family duplex showcase home (duplex
 * tier). Two floors joined by a stair, as `docs/LANES.md` asks of the
 * family duplex estate.
 *
 * Matched to `ref-interior-kitchen-dining-oak.jpg` downstairs (an oak
 * kitchen with open shelves, a long table for six under a woven pendant,
 * plants against the glass) and `ref-interior-apartment-four-rooms.jpg`
 * upstairs (a calm main bedroom, a study, a snug). Learnt from, never
 * copied.
 *
 * Different from the other showcase homes on purpose: the only one on two
 * floors; the stair is the spine of the house; the table for six and the
 * children's room make it the family home, where the studio is for one and
 * Glasshouse for a couple who work from home.
 *
 * Each floor is an interior of its own, the way Number 14's landings are,
 * and the stair is a portal between them. The kit's camera rule holds on
 * both: north and west walls and every north-south partition full height,
 * south and east walls cut to a lip.
 */

import { cutHome } from '../furniture/cutToSize.js';
import { DOORWAY_M } from '../interior/ways.js';
import type { InteriorDef, InteriorObjectDef, InteriorRoomDef } from '../apartment/types.js';
import { ceilingLights } from './fittings.js';

const WIDTH = 12;
const DEPTH = 9;

const MOUNT = {
  picture: 1.35,
  worktop: 0.92,
  wallUnit: 1.5,
  openShelf: 1.62,
  coffeeTable: 0.4,
  dining: 0.75,
  bedside: 0.5,
  desk: 0.75,
  sideboard: 0.8,
  glazing: 0.06,
  pendant: 1.75,
} as const;

/** The front door on the west wall, and the stair beside it. */
export const DUPLEX_DOOR = { x: 0.9, z: 7.9 } as const;
const STAIR = { x: 0.72, z: 4.4, width: 1.1, depth: 3.0 } as const;

/** A plain piece of furniture or a fitting. */
function piece(
  id: string,
  kind: InteriorObjectDef['kind'],
  room: string,
  at: readonly [number, number],
  size: readonly [number, number, number],
  rotation = 0,
  extra: Partial<InteriorObjectDef> = {},
): InteriorObjectDef {
  const [x, z] = at;
  const [width, depth, height] = size;
  return { id, kind, room, x, z, width, depth, height, rotation, solid: true, ...extra };
}

/** Something on a surface or a wall: never solid, always lifted. */
function onTop(
  id: string,
  kind: InteriorObjectDef['kind'],
  room: string,
  at: readonly [number, number],
  size: readonly [number, number, number],
  elevation: number,
  rotation = 0,
): InteriorObjectDef {
  return { ...piece(id, kind, room, at, size, rotation), elevation, solid: false };
}

/** A chair at a table, sat on facing `facing`, stood beside at `stand`. */
function seat(
  id: string,
  room: string,
  at: readonly [number, number],
  facing: number,
  stand: readonly [number, number],
): InteriorObjectDef {
  const [x, z] = at;
  return piece(id, 'chair', room, at, [0.46, 0.46, 0.86], facing, {
    verbs: ['use'],
    interactAt: { x: stand[0], z: stand[1], facing: (facing + 180) % 360 },
    restAt: [{ x, z, surfaceY: 0.49, facing, pose: 'sit' }],
  });
}

/** The stair, the same on both floors so the flight lines up. */
function stair(id: string, room: string, stand: readonly [number, number]): InteriorObjectDef {
  return piece(id, 'floating-stair', room, [STAIR.x, STAIR.z], [STAIR.width, STAIR.depth, 2.8], 0, {
    interactAt: { x: stand[0], z: stand[1], facing: -90 },
  });
}

// ---------------------------------------------------------------------- //
// Ground floor: hall and stair, WC, living and dining, kitchen, utility.
// ---------------------------------------------------------------------- //

const GROUND_ROOMS: readonly InteriorRoomDef[] = [
  {
    id: 'wc',
    name: 'Cloakroom',
    x: [0, 2.6],
    z: [0, 2.2],
    floor: 'tile',
    surface: 'porcelain',
    warmth: 'cool',
  },
  { id: 'hall', name: 'Hall', x: [0, 2.6], z: [2.2, DEPTH], floor: 'board' },
  { id: 'living', name: 'Living room', x: [2.6, 7], z: [0, 4.6], floor: 'board' },
  { id: 'dining', name: 'Dining', x: [2.6, 7], z: [4.6, DEPTH], floor: 'board' },
  { id: 'kitchen', name: 'Kitchen', x: [7, WIDTH], z: [0, 5], floor: 'board' },
  {
    id: 'utility',
    name: 'Utility',
    x: [7, WIDTH],
    z: [5, DEPTH],
    floor: 'tile',
    surface: 'terrazzo',
    warmth: 'cool',
  },
];

export const DUPLEX_GROUND: InteriorDef = {
  id: 'larkhill-duplex-ground',
  name: 'Number 4, ground floor',
  style: 'modern-home',
  ownLight: true,
  solidRooms: true,
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,

  rooms: GROUND_ROOMS,

  walls: [
    { id: 'north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.22 },
    {
      id: 'west',
      from: [0, 0],
      to: [0, DEPTH],
      kind: 'exterior',
      thickness: 0.22,
      openings: [{ at: DUPLEX_DOOR.z, width: DOORWAY_M.front }],
    },
    { id: 'south', from: [0, DEPTH], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.22 },
    { id: 'east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.22 },
    {
      id: 'hall-east',
      from: [2.6, 0],
      to: [2.6, DEPTH],
      kind: 'partition',
      thickness: 0.14,
      openings: [{ at: 6.4, width: 1.2 }],
    },
    {
      id: 'wc-south',
      from: [0, 2.2],
      to: [2.6, 2.2],
      kind: 'partition',
      thickness: 0.12,
      openings: [{ at: 1.9, width: DOORWAY_M.inner }],
    },
    /* The utility behind its own wall, a door into it from the kitchen side. */
    { id: 'utility-west', from: [7, 5], to: [7, DEPTH], kind: 'partition', thickness: 0.14 },
    {
      id: 'utility-north',
      from: [7, 5],
      to: [WIDTH, 5],
      kind: 'partition',
      thickness: 0.12,
      openings: [{ at: 1.2, width: DOORWAY_M.inner }],
    },
  ],

  objects: cutHome([
    // The hall: the door, the stair up, coats and shoes.
    piece(
      'door-front',
      'door',
      'hall',
      [0.11, DUPLEX_DOOR.z],
      [0.1, DOORWAY_M.frontLeaf, 2.15],
      0,
      {
        verbs: ['open', 'close'],
        interactAt: { x: DUPLEX_DOOR.x, z: DUPLEX_DOOR.z, facing: -90 },
      },
    ),
    stair('stair-up', 'hall', [1.85, 4.4]),
    piece('coat-stand', 'coat-stand', 'hall', [2.2, 8.55], [0.45, 0.45, 1.8]),
    piece('shoe-bench', 'sideboard', 'hall', [0.35, 6.4], [1.0, 0.4, 0.45], 90),
    onTop('shoes', 'slippers', 'hall', [0.35, 6.2], [0.3, 0.24, 0.09], 0.45),
    onTop('art-hall', 'picture', 'hall', [2.52, 3.2], [0.6, 0.04, 0.8], MOUNT.picture, 270),
    onTop('mirror-hall', 'mirror', 'hall', [0.12, 6.4], [0.6, 0.04, 0.9], 1.1, 90),
    piece('plant-hall', 'plant', 'hall', [0.45, 2.6], [0.45, 0.45, 1.0]),

    // The cloakroom.
    piece('toilet', 'toilet', 'wc', [0.45, 0.5], [0.45, 0.62, 0.78], 0, {
      verbs: ['use'],
      interactAt: { x: 0.45, z: 1.4, facing: 180 },
    }),
    piece('basin', 'basin', 'wc', [1.75, 0.35], [0.5, 0.42, 0.86], 0, {
      verbs: ['use'],
      interactAt: { x: 1.75, z: 1.15, facing: 180 },
    }),
    onTop('mirror-wc', 'mirror', 'wc', [1.75, 0.12], [0.5, 0.04, 0.6], 1.05),
    onTop('window-wc', 'glazing', 'wc', [1.1, 0], [0.6, 0.22, 0.6], 1.55),

    // The living room: glass either side of the TV, the sofa facing it.
    onTop('glass-living-west', 'glazing', 'living', [3.45, 0], [1.3, 0.22, 2.35], MOUNT.glazing),
    onTop('glass-living-east', 'glazing', 'living', [6.25, 0], [1.2, 0.22, 2.35], MOUNT.glazing),
    piece('media-unit', 'sideboard', 'living', [4.85, 0.32], [1.6, 0.4, 0.5]),
    onTop('tv', 'tv', 'living', [4.85, 0.14], [1.25, 0.06, 0.72], 1.0),
    onTop('books-media', 'books', 'living', [4.3, 0.32], [0.3, 0.2, 0.16], 0.5),
    onTop('speaker-media', 'speaker', 'living', [5.45, 0.32], [0.16, 0.16, 0.24], 0.5),
    piece('rug-living', 'rug', 'living', [4.85, 2.2], [3.0, 2.2, 0.01], 0, { solid: false }),
    piece('coffee-table', 'coffee-table', 'living', [4.85, 1.95], [1.2, 0.6, MOUNT.coffeeTable]),
    onTop('mug-coffee', 'mug', 'living', [4.55, 1.9], [0.11, 0.11, 0.1], MOUNT.coffeeTable),
    onTop('books-coffee', 'books', 'living', [5.15, 2.0], [0.28, 0.2, 0.06], MOUNT.coffeeTable),
    onTop('remote-bowl', 'bowl', 'living', [4.85, 2.05], [0.2, 0.2, 0.06], MOUNT.coffeeTable),
    piece('sofa', 'sofa', 'living', [4.85, 3.5], [2.4, 0.92, 0.8], 180, {
      verbs: ['use'],
      interactAt: { x: 3.2, z: 2.6, facing: 90 },
      restAt: [
        { x: 4.3, z: 3.44, surfaceY: 0.43, facing: 180, pose: 'sit' },
        { x: 5.4, z: 3.44, surfaceY: 0.43, facing: 180, pose: 'sit' },
        { x: 3.9, z: 3.44, surfaceY: 0.43, facing: 90, pose: 'lie', pillowM: 0.19 },
      ],
    }),
    piece('armchair', 'armchair', 'living', [6.45, 1.95], [0.75, 0.75, 0.8], 270, {
      verbs: ['use'],
      interactAt: { x: 6.45, z: 3.0, facing: 0 },
      restAt: [{ x: 6.4, z: 1.95, surfaceY: 0.46, facing: 270, pose: 'sit' }],
    }),
    piece('bookcase', 'bookcase', 'living', [2.85, 1.5], [1.1, 0.34, 1.8], 90),
    piece('plant-living', 'potted-tree', 'living', [2.95, 3.9], [0.5, 0.5, 1.6]),
    onTop('lamp-living', 'table-lamp', 'living', [6.45, 0.4], [0.26, 0.26, 0.42], 0.55),
    piece('side-table-living', 'side-table', 'living', [6.45, 0.4], [0.42, 0.42, 0.55]),

    // Dining: the table for six under a woven pendant.
    piece('dining-table', 'table', 'dining', [4.85, 6.8], [2.1, 0.95, MOUNT.dining], 0, {
      verbs: ['use'],
      interactAt: { x: 4.85, z: 8.3, facing: 0 },
    }),
    seat('chair-n1', 'dining', [4.15, 6.05], 0, [4.15, 5.35]),
    seat('chair-n2', 'dining', [4.85, 6.05], 0, [4.85, 5.35]),
    seat('chair-n3', 'dining', [5.55, 6.05], 0, [5.55, 5.35]),
    seat('chair-s1', 'dining', [4.15, 7.55], 180, [4.15, 8.3]),
    seat('chair-s2', 'dining', [4.85, 7.55], 180, [4.85, 8.3]),
    seat('chair-s3', 'dining', [5.55, 7.55], 180, [5.55, 8.3]),
    onTop('fruit-table', 'bowl', 'dining', [4.85, 6.8], [0.32, 0.32, 0.14], MOUNT.dining),
    onTop('vase-table', 'plant', 'dining', [5.4, 6.8], [0.22, 0.22, 0.4], MOUNT.dining),
    onTop('pendant-dining', 'pendant-lamp', 'dining', [4.85, 6.8], [0.5, 0.5, 0.8], MOUNT.pendant),
    piece('sideboard-dining', 'sideboard', 'dining', [2.88, 8.2], [1.4, 0.42, MOUNT.sideboard], 90),
    onTop('art-dining', 'picture', 'dining', [2.7, 8.2], [1.0, 0.04, 0.7], 1.45, 90),
    onTop('jug-sideboard', 'bottle', 'dining', [2.88, 7.85], [0.14, 0.14, 0.28], MOUNT.sideboard),
    piece('plant-dining', 'plant', 'dining', [6.6, 8.5], [0.5, 0.5, 1.1]),

    // The kitchen: an oak run with open shelves, an island with stools.
    onTop('glass-kitchen', 'glazing', 'kitchen', [7.9, 0], [1.2, 0.22, 1.2], 1.0),
    piece('fridge', 'fridge', 'kitchen', [11.55, 0.4], [0.8, 0.68, 2.0], 0, {
      verbs: ['open', 'close'],
      interactAt: { x: 11.55, z: 1.25, facing: 180 },
    }),
    piece('counter-run', 'counter', 'kitchen', [9.3, 0.4], [3.6, 0.64, MOUNT.worktop]),
    piece('sink', 'sink', 'kitchen', [8.0, 0.4], [0.6, 0.5, 0.95], 0, {
      verbs: ['use'],
      interactAt: { x: 8.0, z: 1.25, facing: 180 },
    }),
    piece('cooker', 'cooker', 'kitchen', [10.3, 0.4], [0.75, 0.64, MOUNT.worktop], 0, {
      verbs: ['use'],
      interactAt: { x: 10.3, z: 1.25, facing: 180 },
    }),
    onTop('shelf-open-1', 'shelf', 'kitchen', [9.2, 0.18], [0.9, 0.26, 0.3], MOUNT.openShelf),
    onTop('shelf-open-2', 'shelf', 'kitchen', [10.4, 0.18], [0.9, 0.26, 0.3], MOUNT.openShelf),
    onTop('jars', 'bottle', 'kitchen', [9.1, 0.2], [0.1, 0.1, 0.18], MOUNT.openShelf + 0.04),
    onTop('bowls-shelf', 'bowl', 'kitchen', [10.4, 0.2], [0.24, 0.24, 0.1], MOUNT.openShelf + 0.04),
    onTop('kettle', 'kettle', 'kitchen', [9.0, 0.35], [0.2, 0.2, 0.26], MOUNT.worktop),
    onTop('herbs-1', 'plant', 'kitchen', [8.55, 0.25], [0.2, 0.2, 0.3], MOUNT.worktop),
    onTop('herbs-2', 'plant', 'kitchen', [8.8, 0.25], [0.2, 0.2, 0.28], MOUNT.worktop),
    onTop('oil', 'bottle', 'kitchen', [10.85, 0.25], [0.08, 0.08, 0.26], MOUNT.worktop),
    piece('island', 'counter', 'kitchen', [9.4, 2.7], [2.4, 0.95, MOUNT.worktop]),
    onTop('fruit-island', 'bowl', 'kitchen', [9.1, 2.7], [0.34, 0.34, 0.15], MOUNT.worktop),
    onTop('mug-island', 'mug', 'kitchen', [9.75, 2.6], [0.11, 0.11, 0.1], MOUNT.worktop),
    onTop('books-island', 'books', 'kitchen', [10.1, 2.75], [0.26, 0.2, 0.05], MOUNT.worktop),
    piece('stool-1', 'bar-stool', 'kitchen', [8.7, 3.55], [0.4, 0.4, 0.68], 180),
    piece('stool-2', 'bar-stool', 'kitchen', [9.4, 3.55], [0.4, 0.4, 0.68], 180),
    piece('stool-3', 'bar-stool', 'kitchen', [10.1, 3.55], [0.4, 0.4, 0.68], 180),
    onTop(
      'pendant-island-1',
      'pendant-lamp',
      'kitchen',
      [8.9, 2.7],
      [0.3, 0.3, 0.7],
      MOUNT.pendant,
    ),
    onTop(
      'pendant-island-2',
      'pendant-lamp',
      'kitchen',
      [9.9, 2.7],
      [0.3, 0.3, 0.7],
      MOUNT.pendant,
    ),
    piece('bin-kitchen', 'pedal-bin', 'kitchen', [11.65, 1.6], [0.34, 0.34, 0.55]),
    piece('plant-kitchen', 'potted-tree', 'kitchen', [7.36, 4.4], [0.5, 0.5, 1.4]),

    // The utility: the washer, the rack, the basket, the bins.
    piece('washer', 'washer', 'utility', [7.5, 8.45], [0.6, 0.6, 0.85], 0, {
      verbs: ['use'],
      interactAt: { x: 7.5, z: 7.55, facing: 180 },
    }),
    piece('counter-utility', 'counter', 'utility', [8.4, 8.45], [1.1, 0.6, MOUNT.worktop]),
    onTop('detergent', 'bottle', 'utility', [8.2, 8.45], [0.12, 0.1, 0.24], MOUNT.worktop),
    piece('drying-rack', 'drying-rack', 'utility', [10.6, 7.1], [0.75, 0.45, 0.95]),
    piece('basket-utility', 'basket', 'utility', [11.5, 8.5], [0.48, 0.36, 0.34]),
    piece('recycling', 'pedal-bin', 'utility', [9.35, 8.55], [0.36, 0.36, 0.6]),
    onTop('shelf-utility', 'shelf', 'utility', [8.4, 8.78], [1.0, 0.26, 0.3], MOUNT.openShelf),
    // The kit's soft and small things, and a light in every room.
    onTop('curtains-living', 'curtains', 'living', [4.85, 0.16], [4.2, 0.1, 2.6], 0.05),
    onTop('throw-sofa', 'throw', 'living', [3.75, 3.5], [0.5, 0.9, 0.4], 0.62, 180),
    piece('floor-lamp', 'floor-lamp', 'living', [2.95, 2.75], [0.4, 0.4, 1.5]),
    onTop('towel-wc', 'towel', 'wc', [2.48, 1.2], [0.4, 0.05, 0.45], 1.0, 270),
    ...ceilingLights(GROUND_ROOMS),
  ]),

  spawnPoints: [
    { x: DUPLEX_DOOR.x, z: DUPLEX_DOOR.z },
    { x: 1.8, z: 7.2 },
  ],
};

// ---------------------------------------------------------------------- //
// Upstairs: landing, bathroom, main bedroom, children's room, snug, study.
// ---------------------------------------------------------------------- //

const UPPER_ROOMS: readonly InteriorRoomDef[] = [
  {
    id: 'bathroom',
    name: 'Bathroom',
    x: [0, 2.6],
    z: [0, 2.2],
    floor: 'tile',
    surface: 'porcelain',
    warmth: 'cool',
  },
  { id: 'landing', name: 'Landing', x: [0, 2.6], z: [2.2, DEPTH], floor: 'board' },
  { id: 'main', name: 'Main bedroom', x: [2.6, 7], z: [0, 4.5], floor: 'board' },
  { id: 'kids', name: 'Children’s room', x: [7, WIDTH], z: [0, 4.5], floor: 'board' },
  { id: 'corridor', name: 'Upstairs hall', x: [2.6, WIDTH], z: [4.5, 6], floor: 'board' },
  { id: 'snug', name: 'Snug', x: [2.6, 7], z: [6, DEPTH], floor: 'board' },
  { id: 'study', name: 'Study', x: [7, WIDTH], z: [6, DEPTH], floor: 'board' },
];

export const DUPLEX_UPPER: InteriorDef = {
  id: 'larkhill-duplex-upper',
  name: 'Number 4, upstairs',
  style: 'modern-home',
  ownLight: true,
  solidRooms: true,
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,

  rooms: UPPER_ROOMS,

  walls: [
    { id: 'north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.22 },
    { id: 'west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.22 },
    { id: 'south', from: [0, DEPTH], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.22 },
    { id: 'east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.22 },
    {
      id: 'landing-east',
      from: [2.6, 0],
      to: [2.6, DEPTH],
      kind: 'partition',
      thickness: 0.14,
      /* The landing runs on into the corridor. A leaf hung here stood open against the next one. */
      openings: [{ at: 5.25, width: DOORWAY_M.inner, doorless: true }],
    },
    {
      id: 'bath-south',
      from: [0, 2.2],
      to: [2.6, 2.2],
      kind: 'partition',
      thickness: 0.12,
      openings: [{ at: 1.9, width: DOORWAY_M.inner }],
    },
    { id: 'bedrooms-split', from: [7, 0], to: [7, 4.5], kind: 'partition', thickness: 0.14 },
    { id: 'back-split', from: [7, 6], to: [7, DEPTH], kind: 'partition', thickness: 0.14 },
    {
      id: 'bedrooms-south',
      from: [2.6, 4.5],
      to: [WIDTH, 4.5],
      kind: 'partition',
      thickness: 0.12,
      openings: [
        { at: 2.2, width: DOORWAY_M.inner },
        { at: 6.9, width: DOORWAY_M.inner },
      ],
    },
    {
      id: 'back-north',
      from: [2.6, 6],
      to: [WIDTH, 6],
      kind: 'partition',
      thickness: 0.12,
      openings: [
        { at: 0.9, width: DOORWAY_M.inner },
        { at: 6.9, width: DOORWAY_M.inner },
      ],
    },
  ],

  objects: cutHome([
    // The landing: the stair down, a runner, a picture, a plant.
    stair('stair-down', 'landing', [1.85, 4.4]),
    piece('runner', 'rug', 'landing', [1.6, 7.4], [1.0, 2.2, 0.01], 0, { solid: false }),
    onTop('art-landing', 'picture', 'landing', [0.12, 7.4], [0.7, 0.04, 0.9], MOUNT.picture, 90),
    piece('plant-landing', 'plant', 'landing', [2.2, 8.6], [0.45, 0.45, 1.0]),
    piece('linen-cupboard', 'wardrobe', 'landing', [0.4, 8.2], [1.0, 0.6, 2.1], 90),

    // The bathroom.
    piece('shower', 'shower', 'bathroom', [0.6, 0.6], [1.0, 1.0, 2.1], 0, {
      verbs: ['use'],
      interactAt: { x: 1.5, z: 1.5, facing: 225 },
    }),
    piece('basin', 'basin', 'bathroom', [2.05, 0.35], [0.5, 0.42, 0.86], 0, {
      verbs: ['use'],
      interactAt: { x: 2.05, z: 1.15, facing: 180 },
    }),
    onTop('mirror-bath', 'mirror', 'bathroom', [2.05, 0.12], [0.5, 0.04, 0.6], 1.05),
    piece('toilet', 'toilet', 'bathroom', [0.4, 1.75], [0.45, 0.62, 0.78], 90, {
      verbs: ['use'],
      interactAt: { x: 1.3, z: 1.75, facing: 270 },
    }),
    piece('towels', 'basket', 'bathroom', [1.35, 0.3], [0.36, 0.36, 0.4]),

    // The main bedroom: the bed under the window, a lamp each side.
    onTop('window-main', 'glazing', 'main', [4.8, 0], [1.8, 0.22, 1.3], 1.0),
    piece('bed-main', 'bed', 'main', [4.8, 1.2], [1.6, 2.0, 0.6], 0, {
      verbs: ['use'],
      interactAt: { x: 4.8, z: 2.75, facing: 180 },
      restAt: [{ x: 4.8, z: 0.58, surfaceY: 0.56, facing: 0, pose: 'lie', pillowM: 0.13 }],
    }),
    piece('bedside-1', 'side-table', 'main', [3.65, 0.35], [0.4, 0.4, MOUNT.bedside]),
    piece('bedside-2', 'side-table', 'main', [5.95, 0.35], [0.4, 0.4, MOUNT.bedside]),
    onTop('lamp-main-1', 'table-lamp', 'main', [3.65, 0.35], [0.24, 0.24, 0.4], MOUNT.bedside),
    onTop('lamp-main-2', 'table-lamp', 'main', [5.95, 0.35], [0.24, 0.24, 0.4], MOUNT.bedside),
    onTop('book-bed', 'books', 'main', [5.95, 0.45], [0.2, 0.14, 0.05], MOUNT.bedside),
    piece('wardrobe-main', 'wardrobe', 'main', [2.98, 3.4], [1.4, 0.6, 2.1], 90, {
      verbs: ['open', 'close'],
      interactAt: { x: 3.85, z: 3.4, facing: 270 },
    }),
    piece('rug-main', 'rug', 'main', [4.8, 2.6], [2.4, 1.4, 0.01], 0, { solid: false }),
    piece('armchair-main', 'armchair', 'main', [6.45, 3.6], [0.7, 0.7, 0.8], 270),
    piece('slippers-main', 'slippers', 'main', [5.7, 2.55], [0.34, 0.26, 0.09], 0, {
      solid: false,
    }),

    // The children's room: a single bed, a desk, toys, a shelf of books.
    onTop('window-kids', 'glazing', 'kids', [9.5, 0], [1.4, 0.22, 1.2], 1.0),
    piece('bed-kids', 'bed', 'kids', [11.35, 1.2], [1.0, 2.0, 0.5], 0, {
      verbs: ['use'],
      interactAt: { x: 10.4, z: 1.6, facing: 90 },
      restAt: [{ x: 11.35, z: 0.58, surfaceY: 0.48, facing: 0, pose: 'lie', pillowM: 0.2 }],
    }),
    piece('desk-kids', 'desk', 'kids', [8.0, 0.4], [1.1, 0.55, MOUNT.desk], 0, {
      verbs: ['use'],
      interactAt: { x: 8.0, z: 1.15, facing: 180 },
    }),
    piece('chair-kids', 'chair', 'kids', [8.0, 0.95], [0.46, 0.46, 0.86], 180, { solid: false }),
    onTop('books-kids', 'books', 'kids', [7.8, 0.35], [0.3, 0.2, 0.16], MOUNT.desk),
    onTop('lamp-kids', 'table-lamp', 'kids', [8.4, 0.35], [0.22, 0.22, 0.36], MOUNT.desk),
    piece('toy-basket', 'basket', 'kids', [11.5, 3.9], [0.5, 0.4, 0.36]),
    piece('beanbag-kids', 'beanbag', 'kids', [8.3, 3.6], [0.7, 0.7, 0.5]),
    piece('rug-kids', 'rug', 'kids', [9.4, 2.6], [2.0, 1.4, 0.01], 0, { solid: false }),
    onTop('shelf-kids', 'wall-shelf', 'kids', [11.2, 0.2], [1.0, 0.26, 0.3], 1.7),

    // The upstairs hall: a console with a lamp, a plant, a runner, a picture.
    onTop('art-corridor', 'picture', 'corridor', [11.88, 5.25], [0.6, 0.04, 0.5], 1.4, 270),
    piece('console-corridor', 'sideboard', 'corridor', [11.65, 5.25], [0.9, 0.36, 0.8], 270),
    onTop('lamp-corridor', 'table-lamp', 'corridor', [11.65, 5.05], [0.22, 0.22, 0.36], 0.8),
    piece('plant-corridor', 'plant', 'corridor', [6.6, 4.8], [0.4, 0.4, 0.9]),
    piece('runner-corridor', 'rug', 'corridor', [7.2, 5.25], [5.0, 0.8, 0.01], 0, { solid: false }),

    // The snug: a small sofa, beanbags, a bookcase, a TV on a stand.
    piece('sofa-snug', 'sofa', 'snug', [4.6, 8.45], [2.0, 0.85, 0.78], 180, {
      verbs: ['use'],
      interactAt: { x: 4.6, z: 7.6, facing: 0 },
      restAt: [
        { x: 4.15, z: 8.39, surfaceY: 0.43, facing: 180, pose: 'sit' },
        { x: 5.05, z: 8.39, surfaceY: 0.43, facing: 180, pose: 'sit' },
      ],
    }),
    // Turned to the TV, so it is sat in from the open floor, not the corner by the side table.
    piece('beanbag-snug', 'beanbag', 'snug', [6.3, 7.3], [0.7, 0.7, 0.5], 180),
    piece('bookcase-snug', 'bookcase', 'snug', [2.85, 7.5], [1.1, 0.34, 1.8], 90),
    piece('tv-stand-snug', 'tv-stand', 'snug', [4.74, 6.4], [1.3, 0.4, 0.5]),
    onTop('tv-snug', 'tv', 'snug', [4.74, 6.4], [0.95, 0.07, 0.56], 0.5),
    piece('rug-snug', 'rug', 'snug', [4.6, 7.6], [2.4, 1.6, 0.01], 0, { solid: false }),
    onTop('mug-snug', 'mug', 'snug', [6.55, 8.6], [0.11, 0.11, 0.1], 0.55),
    piece('side-table-snug', 'side-table', 'snug', [6.55, 8.6], [0.42, 0.42, 0.55]),

    // The study: a desk with two screens, a bookcase, a printer cabinet.
    piece('desk-study', 'desk', 'study', [9.5, 8.6], [1.5, 0.6, MOUNT.desk], 180, {
      verbs: ['use'],
      interactAt: { x: 9.5, z: 7.75, facing: 0 },
    }),
    onTop('laptop-study', 'laptop', 'study', [9.2, 8.6], [0.34, 0.24, 0.02], MOUNT.desk, 180),
    onTop('screen-study', 'tv', 'study', [9.85, 8.75], [0.6, 0.05, 0.38], MOUNT.desk, 180),
    onTop('mug-study', 'mug', 'study', [10.2, 8.5], [0.11, 0.11, 0.1], MOUNT.desk),
    piece('chair-study', 'chair', 'study', [9.5, 8.05], [0.48, 0.48, 0.9], 0, { solid: false }),
    piece('bookcase-study', 'bookcase', 'study', [7.35, 7.5], [1.1, 0.34, 1.8], 90),
    piece('cabinet-study', 'sideboard', 'study', [11.55, 7.0], [0.9, 0.42, 0.7], 270),
    onTop('files', 'books', 'study', [11.55, 7.0], [0.3, 0.24, 0.24], 0.7),
    piece('plant-study', 'plant', 'study', [11.5, 8.55], [0.45, 0.45, 1.0]),
    // The kit's soft and small things, and a light in every room.
    onTop('curtains-main', 'curtains', 'main', [4.8, 0.16], [2.4, 0.1, 2.6], 0.05),
    onTop('throw-bed', 'throw', 'main', [4.8, 2.1], [1.4, 0.4, 0.35], 0.56),
    onTop('charger-bed', 'charger', 'main', [3.65, 0.45], [0.2, 0.15, 0.02], MOUNT.bedside),
    onTop('cable-study', 'cable', 'study', [9.5, 8.45], [0.45, 0.05, 0.01], MOUNT.desk),
    onTop('towel-bath', 'towel', 'bathroom', [2.48, 1.3], [0.45, 0.05, 0.5], 1.0, 270),
    ...ceilingLights(UPPER_ROOMS),
  ]),

  spawnPoints: [{ x: 1.85, z: 4.4 }],
};
