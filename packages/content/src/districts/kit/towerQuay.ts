/**
 * Tower Quay, laid out: the business core on the river.
 *
 * District metres, origin at the district's middle, +x east, +z south, y up.
 * Quay Street, the boulevard, runs east to west through the middle. Two
 * streets cross it. North of it are stone podiums with towers on them, then
 * a row of brick warehouses that face the water, then the quay walk and the
 * river. Meridian Square, the plaza with the clock, is the north-west block.
 * South of the boulevard are more podiums and the tallest tower.
 *
 * Everything a player can stand on, drive on or use is in this file, so the
 * client, the map and the drive lane read one plan.
 */

import { TOWER_QUAY } from '../../homes/places.js';
import type { RoadNetwork } from '../../road/types.js';
import { ROAD_CLASSES } from '../../road/classes.js';
import type { TowerCrown, TowerFacade } from '../../city/towers.js';

/**
 * The ids of the square with the clock and of the walk along the river. Only
 * ids while the district is `listed`: neither is a place anybody can go to.
 */
export const MERIDIAN_SQUARE = `${TOWER_QUAY}/meridian-square`;
export const QUAY_WALK = `${TOWER_QUAY}/quay-walk`;

export const QUAY_PLAN = {
  /** The whole walkable plan. */
  bounds: { minX: -150, maxX: 150, minZ: -52, maxZ: 112 },
  /** Quay Street's centre line, and the two streets that cross it. */
  boulevardZ: 20,
  plumbLaneX: -40,
  halyardStreetX: 50,
  /** Where the pavement ends and a building's front begins, either side of the boulevard. */
  frontNorthZ: 5.6,
  frontSouthZ: 34.4,
  /** The quay walk: from the warehouses' terrace to the water's edge. */
  quay: { fromZ: -34, edgeZ: -50, wallDrop: 2.2 },
  /** The river, from the quay wall to the far bank. */
  river: { toZ: -128, colour: '#3f6f7c' },
  /** Meridian Square. */
  plaza: { minX: -118, maxX: -52, minZ: -34, maxZ: 4 },
  clock: { x: -85, z: -15, height: 11 },
  kiosk: { x: -66, z: -5, out: Math.PI },
  /** Where a journey here puts a raccoon down: the south pavement, looking at the towers. */
  arrival: { x: 24, z: 31.6, facing: Math.PI },
  fog: { near: 140, far: 1500 },
} as const;

/** How far the ground runs past the district's own edge, to the towers on the horizon, metres. */
export const TOWER_QUAY_FAR_M = 330;
const SOUTH_END_Z = 260;

/** Half the width of a road with its pavements. */
const halfRoad = (id: 'main' | 'commercial'): number =>
  ROAD_CLASSES[id].bands.reduce((sum, band) => sum + band.width, 0) / 2 + ROAD_CLASSES[id].pavement;

interface Slab {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** What it is laid in. */
  readonly stone: 'paving' | 'granite';
}

const between = (
  stone: Slab['stone'],
  [minX, maxX]: readonly [number, number],
  [minZ, maxZ]: readonly [number, number],
): Slab => ({
  stone,
  x: minX,
  z: minZ,
  width: maxX - minX,
  depth: maxZ - minZ,
});

/**
 * Every slab behind the footways, its top at the kerb's height: the blocks
 * between the roads, the quay walk, and the lanes' ends where it runs across
 * them. What the scene draws and what people stand on (`streetHeight`).
 */
export const TOWER_QUAY_BLOCKS: readonly Slab[] = (() => {
  const { quay, boulevardZ, plumbLaneX, halyardStreetX } = QUAY_PLAN;
  const [main, lane] = [halfRoad('main'), halfRoad('commercial')];
  const columns = [
    [-TOWER_QUAY_FAR_M, plumbLaneX - lane],
    [plumbLaneX + lane, halyardStreetX - lane],
    [halyardStreetX + lane, TOWER_QUAY_FAR_M],
  ] as const;
  return [
    ...columns.flatMap((across) => [
      between('paving', across, [quay.fromZ, boulevardZ - main]),
      between('paving', across, [boulevardZ + main, SOUTH_END_Z]),
    ]),
    between('granite', [-TOWER_QUAY_FAR_M, TOWER_QUAY_FAR_M], [quay.edgeZ, quay.fromZ]),
    ...[plumbLaneX, halyardStreetX].map((x) =>
      between('granite', [x - lane, x + lane], [quay.fromZ, -29.98]),
    ),
  ];
})();

/** The roads, as the road kit reads them (`world/road/layout.ts`). */
export const TOWER_QUAY_ROADS: RoadNetwork = {
  id: 'tower-quay-roads',
  seed: 'tower-quay',
  nodes: [
    { id: 'tq-west', x: -210, z: 20, control: 'end' },
    { id: 'tq-plumb', x: -40, z: 20, control: 'signals', box: true },
    { id: 'tq-halyard', x: 50, z: 20, control: 'signals' },
    { id: 'tq-east', x: 210, z: 20, control: 'end' },
    { id: 'tq-plumb-quay', x: -40, z: -30, control: 'end' },
    { id: 'tq-plumb-south', x: -40, z: 150, control: 'end' },
    { id: 'tq-halyard-quay', x: 50, z: -30, control: 'end' },
    { id: 'tq-halyard-south', x: 50, z: 150, control: 'end' },
  ],
  segments: [
    {
      id: 'quay-street-west',
      classId: 'main',
      from: 'tq-west',
      to: 'tq-plumb',
      via: [],
      crossings: [{ along: 96, kind: 'zebra' }],
      furniture: 'lamps',
    },
    {
      id: 'quay-street-mid',
      classId: 'main',
      from: 'tq-plumb',
      to: 'tq-halyard',
      via: [],
      crossings: [{ along: 30, kind: 'signal' }],
    },
    {
      id: 'quay-street-east',
      classId: 'main',
      from: 'tq-halyard',
      to: 'tq-east',
      via: [],
      crossings: [{ along: 40, kind: 'zebra' }],
      furniture: 'lamps',
    },
    {
      id: 'plumb-lane-quay',
      classId: 'commercial',
      from: 'tq-plumb',
      to: 'tq-plumb-quay',
      via: [],
      crossings: [],
    },
    {
      id: 'plumb-lane-south',
      classId: 'commercial',
      from: 'tq-plumb',
      to: 'tq-plumb-south',
      via: [],
      crossings: [{ along: 50, kind: 'zebra' }],
      zones: [{ from: 24, to: 44, side: 'left', kind: 'loading' }],
    },
    {
      id: 'halyard-street-quay',
      classId: 'commercial',
      from: 'tq-halyard',
      to: 'tq-halyard-quay',
      via: [],
      crossings: [],
    },
    {
      id: 'halyard-street-south',
      classId: 'commercial',
      from: 'tq-halyard',
      to: 'tq-halyard-south',
      via: [],
      crossings: [{ along: 46, kind: 'zebra' }],
    },
  ],
};

/** A building the kit builds here. Its front is `width` wide and looks along `out`. */
export interface QuayPlot {
  readonly id: string;
  /** Centre of the footprint. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Radians about y the front looks along: 0 is +z (south). */
  readonly out: number;
  readonly storeys: number;
  /** A style of `TOWER_QUAY_KIT`. */
  readonly style: 'stone-podium' | 'stone-arcade' | 'quay-warehouse';
  /** A name for its board; without one it takes the next of the kit's names. */
  readonly name?: string;
  /** What is behind its glass: 0 clothes, 1 grocer, 2 café, 3 books, 4 a lobby. */
  readonly display: number;
}

/* The way a front looks. */
const FACES_SOUTH = 0;
const FACES_NORTH = Math.PI;
const FACES_EAST = Math.PI / 2;
const FACES_WEST = -Math.PI / 2;
/** The middle of a podium north of the boulevard, 22 m deep, and of one south of it, 24 m. */
const NORTH = 5.6 - 11;
const SOUTH = 34.4 + 12;
/** The warehouses: 13 m deep, their fronts on the quay. */
const WHARF = -34 + 6.5 + 1;

export const TOWER_QUAY_PLOTS: readonly QuayPlot[] = [
  /* North of Quay Street, facing it. */
  {
    id: 'tidewater',
    x: -135.5,
    z: NORTH,
    width: 29,
    depth: 22,
    out: FACES_SOUTH,
    storeys: 3,
    style: 'stone-podium',
    name: 'Tidewater Exchange',
    display: 4,
  },
  {
    id: 'quay-house',
    x: -13.5,
    z: NORTH,
    width: 32,
    depth: 22,
    out: FACES_SOUTH,
    storeys: 3,
    style: 'stone-podium',
    name: 'Tern House',
    display: 4,
  },
  {
    id: 'north-arcade',
    x: 22.5,
    z: NORTH,
    width: 35,
    depth: 22,
    out: FACES_SOUTH,
    storeys: 4,
    style: 'stone-arcade',
    display: 3,
  },
  {
    id: 'cormorant',
    x: 79,
    z: NORTH,
    width: 38,
    depth: 22,
    out: FACES_SOUTH,
    storeys: 3,
    style: 'stone-podium',
    name: 'Cormorant Bank',
    display: 4,
  },
  {
    id: 'east-arcade',
    x: 125,
    z: NORTH,
    width: 50,
    depth: 22,
    out: FACES_SOUTH,
    storeys: 5,
    style: 'stone-arcade',
    display: 0,
  },
  /* The warehouses on the quay, facing the water. */
  {
    id: 'gangway',
    x: -17,
    z: WHARF,
    width: 25,
    depth: 13,
    out: FACES_NORTH,
    storeys: 3,
    style: 'quay-warehouse',
    name: 'The Gangway',
    display: 2,
  },
  {
    id: 'saltglass',
    x: 9,
    z: WHARF,
    width: 23,
    depth: 13,
    out: FACES_NORTH,
    storeys: 4,
    style: 'quay-warehouse',
    name: 'Saltglass',
    display: 2,
  },
  {
    id: 'long-lunch',
    x: 30.5,
    z: WHARF,
    width: 18,
    depth: 13,
    out: FACES_NORTH,
    storeys: 3,
    style: 'quay-warehouse',
    name: 'The Long Lunch',
    display: 2,
  },
  {
    id: 'lantern-wharf',
    x: 80,
    z: WHARF,
    width: 38,
    depth: 13,
    out: FACES_NORTH,
    storeys: 4,
    style: 'quay-warehouse',
    name: 'Lantern Wharf',
    display: 3,
  },
  {
    id: 'northlight',
    x: 125,
    z: WHARF,
    width: 48,
    depth: 13,
    out: FACES_NORTH,
    storeys: 3,
    style: 'quay-warehouse',
    name: 'Northlight Gallery',
    display: 0,
  },
  /* South of Quay Street, facing it. */
  {
    id: 'meridian-court',
    x: -14,
    z: SOUTH,
    width: 31,
    depth: 24,
    out: FACES_NORTH,
    storeys: 3,
    style: 'stone-podium',
    name: 'Meridian Court',
    display: 4,
  },
  {
    id: 'south-arcade',
    x: 22,
    z: SOUTH,
    width: 36,
    depth: 24,
    out: FACES_NORTH,
    storeys: 4,
    style: 'stone-arcade',
    display: 2,
  },
  {
    id: 'halyard-rooms',
    x: 78,
    z: SOUTH,
    width: 36,
    depth: 24,
    out: FACES_NORTH,
    storeys: 3,
    style: 'stone-podium',
    name: 'Halyard Rooms',
    display: 4,
  },
  {
    id: 'east-court',
    x: 124,
    z: SOUTH,
    width: 52,
    depth: 24,
    out: FACES_NORTH,
    storeys: 5,
    style: 'stone-arcade',
    display: 3,
  },
  {
    id: 'plumb-line',
    x: -63,
    z: SOUTH,
    width: 26,
    depth: 24,
    out: FACES_NORTH,
    storeys: 4,
    style: 'stone-arcade',
    name: 'The Plumb Line',
    display: 2,
  },
  {
    id: 'slate-sable',
    x: -94,
    z: SOUTH,
    width: 32,
    depth: 24,
    out: FACES_NORTH,
    storeys: 3,
    style: 'stone-podium',
    name: 'Slate and Sable',
    display: 0,
  },
  {
    id: 'west-court',
    x: -130.5,
    z: SOUTH,
    width: 39,
    depth: 24,
    out: FACES_NORTH,
    storeys: 5,
    style: 'stone-podium',
    display: 4,
  },
  /* Down Plumb Lane and Halyard Street, facing the lanes. */
  {
    id: 'keyhole',
    x: -60,
    z: 74,
    width: 26,
    depth: 20,
    out: FACES_EAST,
    storeys: 4,
    style: 'quay-warehouse',
    name: 'Keyhole Lettings',
    display: 3,
  },
  {
    id: 'plumb-west-2',
    x: -60,
    z: 100,
    width: 24,
    depth: 20,
    out: FACES_EAST,
    storeys: 3,
    style: 'stone-arcade',
    display: 1,
  },
  {
    id: 'plumb-east-1',
    x: -20,
    z: 74,
    width: 26,
    depth: 20,
    out: FACES_WEST,
    storeys: 5,
    style: 'stone-arcade',
    display: 0,
  },
  {
    id: 'plumb-east-2',
    x: -20,
    z: 100,
    width: 24,
    depth: 20,
    out: FACES_WEST,
    storeys: 3,
    style: 'quay-warehouse',
    display: 2,
  },
  {
    id: 'halyard-west-1',
    x: 30,
    z: 74,
    width: 26,
    depth: 20,
    out: FACES_EAST,
    storeys: 4,
    style: 'stone-arcade',
    display: 3,
  },
  {
    id: 'halyard-west-2',
    x: 30,
    z: 100,
    width: 24,
    depth: 20,
    out: FACES_EAST,
    storeys: 3,
    style: 'quay-warehouse',
    display: 1,
  },
  {
    id: 'halyard-east-1',
    x: 70,
    z: 74,
    width: 26,
    depth: 20,
    out: FACES_WEST,
    storeys: 3,
    style: 'quay-warehouse',
    display: 2,
  },
  {
    id: 'halyard-east-2',
    x: 70,
    z: 100,
    width: 24,
    depth: 20,
    out: FACES_WEST,
    storeys: 5,
    style: 'stone-arcade',
    display: 0,
  },
];

/** A tower standing on a podium, or past the district's edge on the skyline. */
export interface QuayTower {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Metres up where its glass begins: the podium's roof, or the ground. */
  readonly base: number;
  readonly floors: number;
  readonly facade: TowerFacade;
  readonly crown: TowerCrown;
  readonly tint: string;
  /** A second, narrower stage for the top third. */
  readonly stepped: boolean;
  /** Cut corners, as a share of the narrow side. */
  readonly chamfer: number;
  readonly near: boolean;
}

export const TOWER_QUAY_TOWERS: readonly QuayTower[] = [
  {
    id: 'meridian-tower',
    x: -14,
    z: 47,
    width: 25,
    depth: 19,
    base: 13.5,
    floors: 46,
    facade: 'diagrid',
    crown: 'spire',
    tint: '#e6eef2',
    stepped: true,
    chamfer: 0.16,
    near: true,
  },
  {
    id: 'quay-house-tower',
    x: -13.5,
    z: -6,
    width: 26,
    depth: 17,
    base: 13.5,
    floors: 16,
    facade: 'curtain',
    crown: 'lantern',
    tint: '#ffffff',
    stepped: true,
    chamfer: 0,
    near: true,
  },
  {
    id: 'cormorant-tower',
    x: 79,
    z: -6,
    width: 30,
    depth: 17,
    base: 13.5,
    floors: 24,
    facade: 'stoneglass',
    crown: 'stepped',
    tint: '#f2ece2',
    stepped: true,
    chamfer: 0,
    near: true,
  },
  {
    id: 'tidewater-tower',
    x: -135.5,
    z: -6,
    width: 23,
    depth: 17,
    base: 13.5,
    floors: 20,
    facade: 'fins',
    crown: 'band',
    tint: '#dfe6e4',
    stepped: false,
    chamfer: 0.12,
    near: true,
  },
  {
    id: 'halyard-tower',
    x: 78,
    z: 47,
    width: 28,
    depth: 19,
    base: 13.5,
    floors: 34,
    facade: 'curtain',
    crown: 'fins',
    tint: '#e6eef2',
    stepped: true,
    chamfer: 0.14,
    near: true,
  },
  {
    id: 'slate-tower',
    x: -94,
    z: 47,
    width: 24,
    depth: 19,
    base: 13.5,
    floors: 26,
    facade: 'stoneglass',
    crown: 'lantern',
    tint: '#efe6da',
    stepped: false,
    chamfer: 0,
    near: true,
  },
  /* The far bank, over the river: the skyline a player walks toward. */
  {
    id: 'bank-1',
    x: -210,
    z: -170,
    width: 34,
    depth: 30,
    base: 0,
    floors: 28,
    facade: 'curtain',
    crown: 'band',
    tint: '#e6eef2',
    stepped: true,
    chamfer: 0,
    near: false,
  },
  {
    id: 'bank-2',
    x: -150,
    z: -190,
    width: 30,
    depth: 30,
    base: 0,
    floors: 40,
    facade: 'stoneglass',
    crown: 'spire',
    tint: '#f2ece2',
    stepped: true,
    chamfer: 0.12,
    near: false,
  },
  {
    id: 'bank-3',
    x: -96,
    z: -165,
    width: 36,
    depth: 28,
    base: 0,
    floors: 22,
    facade: 'fins',
    crown: 'plant',
    tint: '#dfe6e4',
    stepped: false,
    chamfer: 0,
    near: false,
  },
  {
    id: 'bank-4',
    x: -40,
    z: -200,
    width: 32,
    depth: 32,
    base: 0,
    floors: 52,
    facade: 'curtain',
    crown: 'lantern',
    tint: '#ffffff',
    stepped: true,
    chamfer: 0.15,
    near: false,
  },
  {
    id: 'bank-5',
    x: 14,
    z: -172,
    width: 38,
    depth: 28,
    base: 0,
    floors: 30,
    facade: 'stoneglass',
    crown: 'stepped',
    tint: '#efe6da',
    stepped: true,
    chamfer: 0,
    near: false,
  },
  {
    id: 'bank-6',
    x: 72,
    z: -196,
    width: 30,
    depth: 30,
    base: 0,
    floors: 44,
    facade: 'fins',
    crown: 'mast',
    tint: '#e6eef2',
    stepped: true,
    chamfer: 0.1,
    near: false,
  },
  {
    id: 'bank-7',
    x: 130,
    z: -168,
    width: 36,
    depth: 28,
    base: 0,
    floors: 26,
    facade: 'curtain',
    crown: 'band',
    tint: '#f6efe6',
    stepped: false,
    chamfer: 0,
    near: false,
  },
  {
    id: 'bank-8',
    x: 196,
    z: -188,
    width: 32,
    depth: 30,
    base: 0,
    floors: 36,
    facade: 'stoneglass',
    crown: 'spire',
    tint: '#f2ece2',
    stepped: true,
    chamfer: 0.12,
    near: false,
  },
  /* Past the ends of Quay Street and behind the south blocks. */
  {
    id: 'west-1',
    x: -250,
    z: 62,
    width: 34,
    depth: 30,
    base: 0,
    floors: 32,
    facade: 'curtain',
    crown: 'stepped',
    tint: '#e6eef2',
    stepped: true,
    chamfer: 0,
    near: false,
  },
  {
    id: 'west-2',
    x: -262,
    z: -22,
    width: 30,
    depth: 30,
    base: 0,
    floors: 24,
    facade: 'stoneglass',
    crown: 'band',
    tint: '#efe6da',
    stepped: false,
    chamfer: 0,
    near: false,
  },
  {
    id: 'east-1',
    x: 252,
    z: 60,
    width: 34,
    depth: 30,
    base: 0,
    floors: 38,
    facade: 'fins',
    crown: 'lantern',
    tint: '#dfe6e4',
    stepped: true,
    chamfer: 0.12,
    near: false,
  },
  {
    id: 'east-2',
    x: 258,
    z: -24,
    width: 30,
    depth: 30,
    base: 0,
    floors: 27,
    facade: 'curtain',
    crown: 'plant',
    tint: '#ffffff',
    stepped: false,
    chamfer: 0,
    near: false,
  },
  {
    id: 'south-1',
    x: -120,
    z: 176,
    width: 36,
    depth: 30,
    base: 0,
    floors: 30,
    facade: 'stoneglass',
    crown: 'stepped',
    tint: '#f2ece2',
    stepped: true,
    chamfer: 0,
    near: false,
  },
  {
    id: 'south-2',
    x: 6,
    z: 186,
    width: 34,
    depth: 30,
    base: 0,
    floors: 42,
    facade: 'curtain',
    crown: 'spire',
    tint: '#e6eef2',
    stepped: true,
    chamfer: 0.14,
    near: false,
  },
  {
    id: 'south-3',
    x: 126,
    z: 178,
    width: 36,
    depth: 30,
    base: 0,
    floors: 33,
    facade: 'fins',
    crown: 'band',
    tint: '#efe6da',
    stepped: false,
    chamfer: 0,
    near: false,
  },
];

/** Something a raccoon can walk up to and use. */
export interface QuaySpot {
  readonly id: 'clock' | 'kiosk' | 'viewer' | 'lettings' | 'tern-house' | 'way-home';
  readonly x: number;
  readonly z: number;
  /** Metres within which the prompt is offered. */
  readonly reach: number;
  /** On the prompt: what it is, and the smaller line under it. */
  readonly label: string;
  readonly note: string;
}

export const TOWER_QUAY_SPOTS: readonly QuaySpot[] = [
  { id: 'clock', x: -85, z: -11.6, reach: 3.4, label: 'Meridian Clock', note: 'Check the time' },
  { id: 'kiosk', x: -66, z: -8.4, reach: 2.6, label: 'Ledger Coffee', note: 'Read the board' },
  { id: 'viewer', x: 8, z: -47.6, reach: 2.4, label: 'Quay viewer', note: 'Look across the river' },
  {
    id: 'lettings',
    x: -48.4,
    z: 74,
    reach: 2.6,
    label: 'Keyhole Lettings',
    note: 'Read the window',
  },
  {
    id: 'tern-house',
    x: -13.5,
    z: 7.4,
    reach: 4.2,
    label: 'Tern House',
    note: 'Go in to the lobby',
  },
  { id: 'way-home', x: -146, z: 31.6, reach: 3.4, label: 'Market Row', note: 'Walk back' },
];

/** What each spot says. Twelve words or fewer a line; funny where it fits. */
export const TOWER_QUAY_LINES = {
  kiosk: [
    'Flat white, and an opinion on your outfit. Both strong.',
    'Today only: the small is large and the large is a bucket.',
    'The board says "no laptops". Three laptops are open.',
  ],
  viewer: [
    'The far bank looks rich. It is looking back, unimpressed.',
    'You can see your street from here. It looks smaller.',
    'A gull lands on the viewer and stares into your soul.',
  ],
  lettings: [
    'Studio, river view if you lean. Rent: do not ask.',
    'A flat with "character". The character is damp.',
    'Penthouse to let. Raccoons considered. Deposits not returned.',
  ],
} as const;

/** The far city's ground past the river and the district, for the horizon. */
export const TOWER_QUAY_REACH_M = 420;
