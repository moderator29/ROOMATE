/**
 * The Green: the park and the lake, as data.
 *
 * The city's one place with no streets and no straight lines. A raccoon
 * arrives on a rise, sees the whole lake at once, and walks down to it. The
 * boathouse is a cafe, the boats are bathtubs, and the ducks run it.
 *
 * Every point here is `[ahead, right]` in metres, measured from where a
 * raccoon arrives and the way he faces (`greenPoint` turns one into the
 * district's own x and z). The first view is what this place is judged by,
 * and written this way a number says where in that view a thing stands: a
 * phone held upright sees 26 cm to each side for every metre ahead.
 */

import { CAMERA } from '../../palette.js';

/** Metres ahead of the arrival, and metres to its right. */
export type GreenPoint = readonly [ahead: number, right: number];

/**
 * The way he faces as he arrives. The street camera comes to rest at one
 * bearing in every place (`CAMERA.yaw`), so the view is laid out along it:
 * he lands with his back to the lens and the lake in front of him.
 */
const HEADING = ((CAMERA.yaw + 180) * Math.PI) / 180;

export const GREEN_PLAN = {
  /** The district's own metres, its origin at the middle of the lake. */
  arrival: { x: 48, z: 48, facing: HEADING },
  /** The rise he arrives on, and how far ahead of him it runs down to the lake path. */
  rise: { height: 2.8, from: 3.2, to: 20 },
  /** The land past the lake path climbs into wooded banks, this high. */
  banks: { height: 4.6, from: 9, to: 44 },
  water: { level: -0.32, bed: -1.5 },
  /** The shore, clockwise from the near side: a smooth curve is drawn through these. */
  shore: [
    [25, -7],
    [25.4, 1],
    [29, 8],
    [35.5, 11.5],
    [41.6, 10.8],
    [45, 6],
    [50, 2],
    [57, 2.6],
    [63.5, 8],
    [68, 18],
    [77, 26],
    [92, 28],
    [108, 21],
    [116, 5],
    [113, -13],
    [100, -25],
    [80, -30],
    [58, -29],
    [39, -24],
    [28, -15],
  ],
  islet: { at: [76, -10], radius: 6.4, height: 0.5 },
  /** From the left bank to the islet: a white arched footbridge. */
  bridge: { from: [77, -30.6], to: [76.2, -16.6], rise: 1.5, width: 1.9 },
  /** The boathouse: the middle of its lake front, and the way that front looks (radians off straight back at the arrival). */
  boathouse: {
    at: [49.6, 4],
    turn: -0.72,
    width: 8.4,
    depth: 11,
    eaves: 3.3,
    pitch: 0.72,
    floor: 0.42,
    deck: { width: 12.4, depth: 4.6 },
  },
  /** Metres from the shore to the middle of the path round the lake, and its width. */
  loop: { out: 4.6, width: 2.4 },
  /** From the gate, over the rise and down to the lake path. */
  walk: {
    width: 2.1,
    through: [
      [-16, -1.2],
      [-8, -0.6],
      [-1.5, 0.15],
      [4, 0.72],
      [9.5, 0.5],
      [15, -0.9],
      [20.6, -3.6],
    ],
  },
  fog: { near: 130, far: 1700 },
  /** How far a raccoon may go: the hedge line. */
  bounds: { minX: -80, maxX: 64, minZ: -80, maxZ: 64 },
} as const;

/** A point of the first view, in the district's own metres. */
export function greenPoint([ahead, right]: GreenPoint): { readonly x: number; readonly z: number } {
  const { x, z, facing } = GREEN_PLAN.arrival;
  const sin = Math.sin(facing);
  const cos = Math.cos(facing);
  return { x: x + ahead * sin - right * cos, z: z + ahead * cos + right * sin };
}

/** A footpath with a name, for the map, the signs and anyone giving directions. */
export interface GreenPath {
  readonly id: string;
  /** `docs/world/NAMING.md`: invented, and the same in any country. */
  readonly name: string;
  readonly kind: 'walk' | 'loop' | 'bridge' | 'jetty';
  readonly width: number;
  /** In the district's own metres, in order. A `loop` closes on itself. */
  readonly points: readonly { readonly x: number; readonly z: number }[];
}

/** The jetty, from the deck out over the lake, in the boathouse's own frame: +x right, +z over the water. */
export const GREEN_JETTY = { x: -4, from: 4.6, to: 10.6, width: 1.5 } as const;

function jettyPoint(along: number): { readonly x: number; readonly z: number } {
  const { at, turn } = GREEN_PLAN.boathouse;
  const base = greenPoint(at);
  const facing = greenBearing(Math.PI + turn);
  return {
    x: base.x + GREEN_JETTY.x * Math.cos(facing) + along * Math.sin(facing),
    z: base.z - GREEN_JETTY.x * Math.sin(facing) + along * Math.cos(facing),
  };
}

/**
 * Every path in the park. There are no roads here, so there is no road
 * network: these lines are what the map draws and names instead. The lake
 * path is given as the shore it follows, `GREEN_PLAN.loop.out` metres out.
 */
export const GREEN_PATHS: readonly GreenPath[] = [
  {
    id: 'crumb-walk',
    name: 'Crumb Walk',
    kind: 'walk',
    width: GREEN_PLAN.walk.width,
    points: GREEN_PLAN.walk.through.map((point) => greenPoint(point)),
  },
  {
    id: 'the-long-waddle',
    name: 'The Long Waddle',
    kind: 'loop',
    width: GREEN_PLAN.loop.width,
    points: GREEN_PLAN.shore.map((point) => greenPoint(point)),
  },
  {
    id: 'second-thoughts-bridge',
    name: 'Second Thoughts Bridge',
    kind: 'bridge',
    width: GREEN_PLAN.bridge.width,
    points: [greenPoint(GREEN_PLAN.bridge.from), greenPoint(GREEN_PLAN.bridge.to)],
  },
  {
    id: 'plug-jetty',
    name: 'Plug Jetty',
    kind: 'jetty',
    width: GREEN_JETTY.width,
    points: [jettyPoint(GREEN_JETTY.from), jettyPoint(GREEN_JETTY.to)],
  },
];

/** A bearing measured from the way he arrives facing, as the district's own. */
export function greenBearing(off: number): number {
  return GREEN_PLAN.arrival.facing + off;
}

/** Seats, tables and counters, cut for raccoons (`docs/DECISIONS.md`, 22 December). */
export const GREEN_SEAT = { top: 0.3, depth: 0.35, width: 1.7, table: 0.56 } as const;

export interface GreenTree {
  readonly species:
    'avenue-oak' | 'avenue-lime' | 'young-birch' | 'flowering-cherry' | 'field-maple';
  readonly at: GreenPoint;
  readonly height: number;
  readonly spread: number;
}

/** The trees that make the first view: everything else is scattered over the banks. */
export const GREEN_TREES: readonly GreenTree[] = [
  { species: 'avenue-oak', at: [7.6, -3.5], height: 12, spread: 12.5 },
  { species: 'avenue-lime', at: [13, 14.5], height: 13, spread: 11 },
  { species: 'field-maple', at: [-2.6, 7.8], height: 9.5, spread: 8.2 },
  { species: 'flowering-cherry', at: [23, 12.5], height: 5.2, spread: 4.8 },
  { species: 'young-birch', at: [17.5, -11], height: 6.4, spread: 3.2 },
  { species: 'young-birch', at: [19.5, -13.4], height: 5.4, spread: 2.8 },
  { species: 'avenue-lime', at: [60, 26], height: 13.5, spread: 11.5 },
  { species: 'avenue-oak', at: [45, 25], height: 12.5, spread: 12.5 },
  { species: 'flowering-cherry', at: [79.4, -12.6], height: 4.6, spread: 4.4 },
  { species: 'flowering-cherry', at: [38, 18], height: 4.8, spread: 4.4 },
];

/** Park benches: where, and the bearing a sitter looks along, off the arrival's own. */
export const GREEN_BENCHES: readonly { readonly at: GreenPoint; readonly look: number }[] = [
  { at: [12.4, 3.3], look: -0.25 },
  { at: [18.6, -7.4], look: 0.2 },
  { at: [23.2, 14.4], look: -0.5 },
];

/** Low lanterns along the walk and the water: warm pools by night, dark lawns between. */
export const GREEN_LANTERNS: readonly GreenPoint[] = [
  [12.4, -2.9],
  [17.6, 5.2],
  [21.4, -12],
  [30, 14.6],
  [-7, 1.6],
];

export type TubPaint = 'cream' | 'mint' | 'rose';

/**
 * The boats: claw-foot bathtubs with a shower rail for a mast and the
 * curtain for a sail. Each goes round its own slow oval.
 */
export const GREEN_TUBS: readonly {
  readonly at: GreenPoint;
  readonly round: readonly [ahead: number, right: number];
  readonly seconds: number;
  readonly start: number;
  readonly paint: TubPaint;
}[] = [
  { at: [31.6, -2.4], round: [1.9, 2.3], seconds: 74, start: 0.5, paint: 'rose' },
  { at: [46, -9], round: [4.5, 5], seconds: 96, start: 2.4, paint: 'mint' },
  { at: [62, -4], round: [4, 5.4], seconds: 110, start: 4.6, paint: 'cream' },
  { at: [92, 8], round: [8, 11], seconds: 150, start: 1.2, paint: 'rose' },
];

/** Families of ducks, each trailing its leader round an oval. */
export const GREEN_DUCKS: readonly {
  readonly at: GreenPoint;
  readonly round: readonly [ahead: number, right: number];
  readonly seconds: number;
  readonly count: number;
}[] = [
  { at: [33, -10.4], round: [1.6, 2.6], seconds: 58, count: 5 },
  { at: [38, 3.6], round: [2.2, 3.4], seconds: 70, count: 3 },
  { at: [70, 8], round: [5, 3], seconds: 90, count: 4 },
];

/** The patrol: ducks on foot, going to and fro over the walk as if checking tickets. */
export const GREEN_PATROL = { at: [4.1, 1.28], round: [0.75, 0.4], seconds: 46, count: 3 } as const;

export const GREEN_COLOURS = {
  lawn: '#c2ea86',
  shallow: '#5d9287',
  deep: '#1d4b56',
  gravel: '#ead2a8',
  edging: '#a89a86',
  boards: '#f6efdf',
  tiles: '#d3694a',
  trim: '#2f5d50',
  frame: '#f4f0e6',
  lamp: '#ffd9a0',
} as const;

/** The board by the walk. Four short lines, read from the arrival. */
export const GREEN_BOARD = {
  title: 'THE GREEN',
  lines: ['Ducks run this lake.', 'Bread is due Friday.'],
} as const;

export const GREEN_CAFE_NAME = 'The Damp Biscuit';
