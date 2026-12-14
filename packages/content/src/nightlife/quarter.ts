/**
 * Lampside's nightlife quarter, laid out in metres.
 *
 * Two streets meet at a chamfered corner (`docs/design/NIGHTLIFE.md` §1):
 * Lantern Parade runs east and west along `z = 0`, 22 m from facade to
 * facade; Late Lane runs north from it between `x = 0` and `x = 14`. +X is
 * east, +Z is south, as everywhere in the world.
 *
 * Buildings stand at the build flow's true heights: a 4.5 m shop ground
 * floor and 3.0 m storeys above (`docs/BUILD-FLOW.md` ruling 2). They are
 * this quarter's own shells until Lane 10's kit lands; each record holds
 * only what the kit also needs (footprint, storeys, material, wash), so the
 * swap changes the mesh and nothing else. Lane 2 places the quarter in the
 * city by one offset.
 *
 * At night every building is washed in one colour of its own, as the
 * boulevard reference does, and the venues carry the only neon.
 */

import { DEEP_END, HALF_MEASURES, LOUD_NEIGHBOURS, SMALL_HOURS, THIN_AIR } from './venues.js';

export const QUARTER_STOREY = { ground: 4.5, upper: 3.0 } as const;

/** Height of a building of `storeys` floors, to the top of its parapet. */
export function quarterHeight(storeys: number): number {
  return QUARTER_STOREY.ground + Math.max(0, storeys - 1) * QUARTER_STOREY.upper + 0.9;
}

export type FacadeMaterial = 'dark-brick' | 'stone' | 'render' | 'concrete' | 'red-brick';
export type Face = 'north' | 'south' | 'east' | 'west';

export interface QuarterBuilding {
  readonly id: string;
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
  readonly storeys: number;
  readonly material: FacadeMaterial;
  /** The building's own wash colour at night, thrown up its street faces. */
  readonly wash: string;
  /** Which faces front a street: lit, windowed, with a shopfront. */
  readonly street: readonly Face[];
  /** Metres cut off the street corner, where two street faces meet. */
  readonly chamfer?: number;
  /** A shallow barrel roof (the baths) instead of a flat parapet. */
  readonly roof?: 'flat' | 'barrel';
  /** Share of upper windows lit at ten at night. */
  readonly lit: number;
  /**
   * What the ground floor's street face is: a row of shopfronts (the
   * default), or a blank wall for a venue that is all door and no window
   * (the baths, the theatre).
   */
  readonly groundFloor?: 'shops' | 'blank';
  /** False where a face carries something big (the event screen): no balconies. */
  readonly balconies?: boolean;
}

/** A venue's front: where its door, sign and light are. */
export interface VenueFront {
  readonly venueId: string;
  readonly buildingId: string;
  readonly face: Face;
  /** Centre of the door along the face, in world metres on the face's axis. */
  readonly door: number;
  /** Width of the lit front along the face. */
  readonly width: number;
  /** The rooftop venue is on the roof; its door is the lobby. */
  readonly onRoof?: boolean;
}

export const QUARTER_BUILDINGS: readonly QuarterBuilding[] = [
  // North side of the Parade, west of the lane.
  {
    id: 'corner-house',
    x: [-24, 0],
    z: [-30, -11],
    storeys: 6,
    material: 'stone',
    wash: '#ffcf8a',
    street: ['south', 'east'],
    chamfer: 4,
    lit: 0.55,
  },
  {
    id: 'parade-house',
    x: [-52, -24],
    z: [-32, -11],
    storeys: 9,
    material: 'concrete',
    wash: '#19e3c8',
    street: ['south'],
    lit: 0.45,
  },
  {
    id: 'harbour-rooms',
    x: [-80, -52],
    z: [-30, -11],
    storeys: 6,
    material: 'render',
    wash: '#dfe8ff',
    street: ['south'],
    lit: 0.6,
  },
  // North side, east of the lane.
  {
    id: 'lane-east-corner',
    x: [14, 40],
    z: [-28, -11],
    storeys: 7,
    material: 'concrete',
    wash: '#2f8cff',
    street: ['south', 'west'],
    chamfer: 3,
    lit: 0.5,
  },
  {
    id: 'east-block',
    x: [40, 72],
    z: [-30, -11],
    storeys: 5,
    material: 'render',
    wash: '#39d98a',
    street: ['south'],
    lit: 0.5,
  },
  // Late Lane.
  {
    id: 'the-baths',
    x: [-26, 0],
    z: [-64, -30],
    storeys: 3,
    material: 'red-brick',
    wash: '#00e5ff',
    street: ['east'],
    roof: 'barrel',
    lit: 0.2,
    groundFloor: 'blank',
  },
  {
    id: 'the-theatre',
    x: [14, 38],
    z: [-58, -28],
    storeys: 4,
    material: 'dark-brick',
    wash: '#ff6a3d',
    street: ['west'],
    lit: 0.3,
    groundFloor: 'blank',
  },
  {
    id: 'gable-tower',
    x: [-12, 26],
    z: [-96, -64],
    storeys: 12,
    material: 'concrete',
    wash: '#ff2e93',
    street: ['south'],
    lit: 0.5,
    balconies: false,
  },
  // South side of the Parade.
  {
    id: 'south-1',
    x: [-80, -46],
    z: [11, 30],
    storeys: 5,
    material: 'stone',
    wash: '#ffb347',
    street: ['north'],
    lit: 0.5,
  },
  {
    id: 'south-2',
    x: [-46, -20],
    z: [11, 28],
    storeys: 7,
    material: 'render',
    wash: '#e6ecff',
    street: ['north'],
    lit: 0.55,
  },
  {
    id: 'south-3',
    x: [-20, 8],
    z: [11, 30],
    storeys: 4,
    material: 'dark-brick',
    wash: '#ffcf8a',
    street: ['north'],
    lit: 0.6,
  },
  {
    id: 'south-4',
    x: [8, 36],
    z: [11, 30],
    storeys: 6,
    material: 'concrete',
    wash: '#19e3c8',
    street: ['north'],
    lit: 0.5,
  },
  {
    id: 'south-5',
    x: [36, 72],
    z: [11, 28],
    storeys: 8,
    material: 'stone',
    wash: '#9b6bff',
    street: ['north'],
    lit: 0.45,
  },
];

export const VENUE_FRONTS: readonly VenueFront[] = [
  { venueId: SMALL_HOURS, buildingId: 'corner-house', face: 'south', door: -8.5, width: 9 },
  { venueId: HALF_MEASURES, buildingId: 'corner-house', face: 'south', door: -18, width: 9 },
  {
    venueId: THIN_AIR,
    buildingId: 'parade-house',
    face: 'south',
    door: -38,
    width: 6,
    onRoof: true,
  },
  { venueId: DEEP_END, buildingId: 'the-baths', face: 'east', door: -46, width: 12 },
  { venueId: LOUD_NEIGHBOURS, buildingId: 'the-theatre', face: 'west', door: -42, width: 14 },
];

/** Tall towers beyond the quarter, so every view ends in a skyline. */
export const QUARTER_SKYLINE: readonly {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
}[] = [
  { x: -120, z: -140, w: 26, d: 26, h: 96 },
  { x: -70, z: -150, w: 22, d: 30, h: 74 },
  { x: -30, z: -170, w: 30, d: 24, h: 120 },
  { x: 30, z: -150, w: 24, d: 24, h: 88 },
  { x: 70, z: -130, w: 30, d: 28, h: 64 },
  { x: 120, z: -160, w: 26, d: 26, h: 110 },
  { x: 150, z: -90, w: 22, d: 22, h: 58 },
  { x: -150, z: -80, w: 24, d: 24, h: 66 },
  { x: 160, z: 60, w: 26, d: 26, h: 80 },
  { x: -160, z: 70, w: 26, d: 26, h: 70 },
  { x: 0, z: 120, w: 30, d: 30, h: 90 },
];

/** The street's cross-section. */
export const QUARTER_STREET = {
  /** Lantern Parade: facade line either side, kerb line either side. */
  paradeFacade: 11,
  paradeKerb: 6,
  /** Parking lane inside each kerb. */
  parkingWidth: 2.4,
  /** Late Lane: west and east facades, the kerbs between. */
  laneWestFacade: 0,
  laneEastFacade: 14,
  laneWestKerb: 5,
  laneEastKerb: 11,
  /** How far each street is drawn. */
  paradeFrom: -90,
  paradeTo: 80,
  laneTo: -64,
  kerbHeight: 0.14,
} as const;

/** Where things stand on the street, for the scene to draw. */
export const QUARTER_PROPS = {
  /** Plane trees in string lights, along both Parade pavements. */
  trees: [
    ...[-74, -65, -56, -47, -29, -20, 20, 29, 38, 47, 56, 65].map((x) => ({ x, z: -8.3 })),
    ...[-74, -65, -56, -47, -38, -29, -20, -11, -2, 7, 16, 25, 34, 43, 52, 61, 70].map((x) => ({
      x,
      z: 8.3,
    })),
  ],
  /** Lamp columns at the kerbs. */
  lamps: [
    ...[-72, -54, -36, -18, 18, 36, 54].map((x) => ({ x, z: -6.5, face: 'south' as const })),
    ...[-63, -45, -27, -9, 9, 27, 45, 63].map((x) => ({ x, z: 6.5, face: 'north' as const })),
    ...[-20, -38, -56].map((z) => ({ x: 4.6, z, face: 'east' as const })),
  ],
  /** Low bollard lights on the pavement edge. */
  bollards: [
    ...[-60, -50, -42, -34, -26, 22, 32, 44, 58].map((x) => ({ x, z: -6.6 })),
    ...[-14, -24, -34, -50, -58].map((z) => ({ x: 4.62, z })),
  ],
  /** The Deep End's queue: along the facade, a rope line beside it. */
  deepEndQueue: { x: 1.3, zFrom: -43.5, zTo: -31.5, ropeX: 2.5 },
  /** Loud Neighbours' queue, on the east pavement. */
  theatreQueue: { x: 12.9, zFrom: -39.5, zTo: -30 },
  /** Small Hours' terrace on the Parade pavement, railed. */
  terrace: { x: [-10.5, -1.5] as const, z: [-10.4, -7.6] as const, tables: [-9, -6, -3] },
  /** Standing tables outside Half Measures. */
  standing: [-22, -19, -16].map((x) => ({ x, z: -9.2 })),
  /** The taxi rank, on the north kerb in front of Parade House. */
  taxiRank: { x: [-48, -32] as const, z: -4.8 },
  /** The night-bus shelter on the south pavement. */
  busShelter: { x: -32, z: 7.6 },
  /** The grill cart under its own lamp. */
  grillCart: { x: 24, z: 8.6 },
  /** The bulb canopy strung across the mouth of Late Lane. */
  laneBulbs: [-13, -19, -25, -31, -37],
  /** The poster wall on the baths' south end. */
  posterWall: { x: 0.05, z: [-36, -31] as const },
  /** The searchlights behind the theatre on a headline night. */
  searchlights: [
    { x: 30, z: -60 },
    { x: -18, z: -70 },
  ],
} as const;

/** Where the harness and the hand-back shots stand. */
export const QUARTER_VIEWS = {
  corner: { position: [-21, 1.8, 3.6], target: [2, 6.0, -22] },
  lane: { position: [8.2, 1.75, -12], target: [4.5, 4.6, -56] },
  parade: { position: [44, 2.1, 4.6], target: [-12, 5.2, -9] },
  door: { position: [8.6, 1.7, -36], target: [0, 2.2, -46] },
  overview: { position: [56, 46, 52], target: [-8, 0, -28] },
} as const;

export type QuarterViewId = keyof typeof QUARTER_VIEWS;
