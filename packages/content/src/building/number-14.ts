/**
 * Number 14: the shared parts of the building Flat 3B is in.
 *
 * `docs/global/12-WORLD-AREAS.md` puts the residential building's shared
 * parts second on its list, and gives their reason to exist plainly: they
 * are the only route in and out. So this file is the route — three landings,
 * a stair and a lift — and nothing in it is decoration for its own sake.
 *
 * What the art is matching, as CLAUDE.md §5 asks:
 * - Apartment references 03 to 06, 04 the target: the same green wainscot to
 *   a pale rail, the same chunky low-poly masses with a visible slab edge,
 *   the same soft even daylight. A landing made of another material language
 *   would make walking out of the front door read as walking into another
 *   game, which §10 of the world directive forbids by name.
 * - The brand boards 01 and 02 for the lift panel's warm gold on charcoal.
 *
 * Every floor is the same core — stair west, lift on the north wall — because
 * that is how a building works, and the floors tell themselves apart by what
 * is on the rest of the north wall: the street door and the pigeonholes on
 * the ground, home and a neighbour on the third, the drying landing and the
 * window over Market Row at the top.
 */

import type { InteriorDef, InteriorObjectDef, ObjectKind, WallDef } from '../apartment/types.js';

/** The landing is the full width of the building and the depth of its core. */
const WIDTH = 16;
const DEPTH = 6;
/** Where the stair core stops and the landing proper begins, in metres. */
const CORE_X = 4.4;
/** Sill height, the same as the flat's: references 04 and 05. */
const SILL = 0.95;

/**
 * The walls, identical on every floor. North and west are full height, so
 * the camera — fixed to the south-east, as in reference 04 — sees them
 * behind the landing; south and east are low and get cut to a lip.
 */
const WALLS: readonly WallDef[] = [
  { id: 'landing-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'landing-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.2 },
  { id: 'landing-south', from: [0, DEPTH], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.2 },
  { id: 'landing-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.2 },
  // A stub off the north wall, the way the flat separates hall from living
  // room: enough to read the stair core as its own space, short enough that
  // nothing stands between the camera and the landing.
  { id: 'landing-core', from: [CORE_X, 0], to: [CORE_X, 2.4], kind: 'low', thickness: 0.15 },
];

const ROOMS = [
  { id: 'stairwell', name: 'Stairwell', x: [0, CORE_X], z: [0, DEPTH], floor: 'tile' } as const,
  {
    id: 'landing',
    name: 'Landing',
    x: [CORE_X, WIDTH],
    z: [0, DEPTH],
    floor: 'tile',
    warmth: 'cool',
  } as const,
];

/** A door leaf on the north wall: thin in z once the quarter turn is applied. */
function northDoor(id: string, x: number): InteriorObjectDef {
  return {
    id,
    kind: 'door',
    room: 'landing',
    x,
    z: 0.16,
    // Laid out thin in x and wide in z, then turned a quarter onto the wall,
    // which is the orientation the leaf's hinge and handle are built for.
    width: 0.12,
    depth: 1.05,
    height: 2.1,
    rotation: 90,
    solid: true,
  };
}

/**
 * Footprints for the odds and ends that collect on a landing, in metres.
 *
 * One size per kind rather than one per object: a bag of rubbish is a bag of
 * rubbish on any floor, and a landing that wants a different one wants a
 * different kind.
 */
const DRESSING: Readonly<Partial<Record<ObjectKind, readonly [number, number, number]>>> = {
  books: [0.5, 0.34, 0.26],
  bottle: [0.13, 0.13, 0.27],
  'bin-bag': [0.58, 0.54, 0.66],
};

interface Dressing {
  readonly id: string;
  readonly kind: keyof typeof DRESSING;
  readonly x: number;
  readonly z: number;
}

/** Small things on the floor: never solid, so nothing can wedge a way out. */
function dressing(items: readonly Dressing[]): readonly InteriorObjectDef[] {
  return items.map((item) => {
    const [width, depth, height] = DRESSING[item.kind] ?? [0.4, 0.4, 0.4];
    return {
      id: item.id,
      kind: item.kind,
      room: 'landing',
      x: item.x,
      z: item.z,
      width,
      depth,
      height,
      rotation: 0,
      solid: false,
    };
  });
}

/** The core every floor shares: the flight, its window, and the lift. */
function core(suffix: string): readonly InteriorObjectDef[] {
  return [
    {
      id: `stair-${suffix}`,
      kind: 'stair',
      room: 'stairwell',
      x: 2.1,
      z: 3.3,
      width: 3.4,
      depth: 4.2,
      height: 2.1,
      rotation: 0,
      solid: true,
      interactAt: { x: 5.1, z: 3.3, facing: -90 },
    },
    {
      id: `window-stair-${suffix}`,
      kind: 'window',
      room: 'stairwell',
      x: 0.1,
      z: 1.4,
      width: 0.1,
      depth: 1.6,
      height: 1.3,
      elevation: SILL,
      rotation: 0,
      solid: false,
    },
    {
      id: `lift-${suffix}`,
      kind: 'lift',
      room: 'landing',
      x: 6.1,
      z: 0.2,
      width: 1.7,
      depth: 0.34,
      height: 2.3,
      rotation: 0,
      solid: true,
      interactAt: { x: 6.1, z: 1.4, facing: 180 },
    },
  ];
}

function landing(
  id: string,
  name: string,
  /** Short tag the core's object ids carry: `stair-third`, `lift-ground`. */
  tag: string,
  extra: readonly InteriorObjectDef[],
): InteriorDef {
  return {
    id,
    name,
    width: WIDTH,
    depth: DEPTH,
    cellSize: 0.25,
    rooms: ROOMS,
    walls: WALLS,
    /* A communal stair: cream over hard floors, the ceiling on. */
    style: 'hall',
    objects: [...core(tag), ...extra],
    // Middle of the landing, clear of the lift and the flight. Arrival is a
    // place's own business; this is only where a lone test or harness starts.
    spawnPoints: [{ x: 9, z: 3 }],
  };
}

/** The ground floor: the way out, and everybody's post. */
export const NUMBER_14_GROUND: InteriorDef = landing('number-14-ground', 'Ground floor', 'ground', [
  { ...northDoor('door-street', 13.4), interactAt: { x: 13.4, z: 1.2, facing: 180 } },
  {
    id: 'mat-street',
    kind: 'rug',
    room: 'landing',
    x: 13.4,
    z: 1.5,
    width: 1.3,
    depth: 0.8,
    height: 0.01,
    rotation: 0,
    solid: false,
  },
  {
    id: 'postboxes',
    kind: 'postbox',
    room: 'landing',
    x: 9.1,
    z: 0.19,
    width: 2.2,
    depth: 0.26,
    height: 1.1,
    elevation: 0.75,
    rotation: 0,
    solid: false,
  },
  {
    id: 'noticeboard',
    kind: 'pinboard',
    room: 'landing',
    x: 11.5,
    z: 0.14,
    width: 1.1,
    depth: 0.06,
    height: 0.8,
    elevation: 1.05,
    rotation: 0,
    solid: false,
  },
  { ...northDoor('door-bins', 15.3), interactAt: { x: 15.1, z: 1.2, facing: 180 } },
  {
    id: 'plant-ground',
    kind: 'plant',
    room: 'landing',
    x: 7.6,
    z: 0.5,
    width: 0.5,
    depth: 0.5,
    height: 1,
    rotation: 0,
    solid: false,
  },
  /*
   * The near half of the landing, which the camera looks straight down on.
   *
   * It was four metres of bare tile: the fixed three-quarter view puts the
   * raccoon against the north wall and gives the whole bottom of the frame
   * to the floor, and reference 04 has no empty floor anywhere in it. These
   * are the things that actually pile up by a street door, kept low and
   * walk-through so the way out is never blocked.
   */
  ...dressing([
    { id: 'papers-ground', kind: 'books', x: 10.6, z: 3.9 },
    { id: 'bottle-ground', kind: 'bottle', x: 13.2, z: 3.4 },
    { id: 'bags-ground', kind: 'bin-bag', x: 15, z: 3.7 },
  ]),
]);

/** The third floor: home, and the neighbour who never answers. */
export const NUMBER_14_THIRD: InteriorDef = landing('number-14-third', 'Third floor', 'third', [
  { ...northDoor('door-3b', 12.6), interactAt: { x: 12.6, z: 1.2, facing: 180 } },
  {
    id: 'mat-3b',
    kind: 'rug',
    room: 'landing',
    x: 12.6,
    z: 1.5,
    width: 1.2,
    depth: 0.75,
    height: 0.01,
    rotation: 0,
    solid: false,
  },
  { ...northDoor('door-3a', 8.9), interactAt: { x: 8.9, z: 1.2, facing: 180 } },
  /*
   * 3C, and the one neighbour on this floor who opens her door.
   *
   * The landing had two leaves on it — yours and a flat that has never once
   * answered — which is a corridor rather than a floor of a building. The
   * third door is the Night Nurse's, `docs/SUGGESTIONS.md` #141: somebody
   * with a door of their own on your floor who knows who came in late.
   */
  { ...northDoor('door-3c', 10.9), interactAt: { x: 10.9, z: 1.2, facing: 180 } },
  {
    id: 'mat-3c',
    kind: 'rug',
    room: 'landing',
    x: 10.9,
    z: 1.5,
    width: 1.1,
    depth: 0.7,
    height: 0.01,
    rotation: 0,
    solid: false,
  },
  {
    id: 'boots-3c',
    kind: 'slippers',
    room: 'landing',
    x: 11.9,
    z: 0.6,
    width: 0.34,
    depth: 0.26,
    height: 0.12,
    rotation: 0,
    solid: false,
  },
  {
    id: 'parcels-3a',
    kind: 'basket',
    room: 'landing',
    x: 9.9,
    z: 0.55,
    width: 0.46,
    depth: 0.38,
    height: 0.34,
    rotation: 0,
    solid: false,
  },
  /*
   * The landing clock, which is four minutes fast and has been since
   * anyone moved in. It stood here as a `sign` until this pass, and the
   * sign builder paints one fixed slogan in gold capitals — a flat-living
   * joke that read as a shop hoarding on a communal landing, and as filler
   * in a screen a player can see. A clock says the same thing about the
   * place and says it in the building's own language.
   */
  {
    id: 'clock-third',
    kind: 'clock',
    room: 'landing',
    x: 7.3,
    z: 0.14,
    width: 0.34,
    depth: 0.06,
    height: 0.34,
    elevation: 1.72,
    rotation: 0,
    solid: false,
  },
  {
    id: 'plant-third',
    kind: 'plant',
    room: 'landing',
    x: 15.2,
    z: 1,
    width: 0.52,
    depth: 0.52,
    height: 1.1,
    rotation: 0,
    solid: false,
  },
  /* The runner somebody laid, and the recycling nobody has taken down. */
  {
    id: 'runner-third',
    kind: 'rug',
    room: 'landing',
    x: 10.6,
    z: 3.7,
    width: 7.2,
    depth: 1.5,
    height: 0.01,
    rotation: 0,
    solid: false,
  },
  ...dressing([
    { id: 'recycling-third', kind: 'books', x: 14.7, z: 3.3 },
    { id: 'bags-third', kind: 'bin-bag', x: 6.2, z: 4.1 },
  ]),
]);

/** The top floor: where the washing goes, and the window worth the climb. */
export const NUMBER_14_FIFTH: InteriorDef = landing('number-14-fifth', 'Fifth floor', 'fifth', [
  { ...northDoor('door-5c', 9.4), interactAt: { x: 9.4, z: 1.2, facing: 180 } },
  {
    id: 'window-fifth',
    kind: 'window',
    room: 'landing',
    x: 13.6,
    z: 0.12,
    width: 2.6,
    depth: 0.1,
    height: 1.5,
    elevation: SILL,
    rotation: 90,
    solid: false,
  },
  {
    id: 'rack-fifth',
    kind: 'drying-rack',
    room: 'landing',
    x: 12.4,
    z: 2.5,
    width: 1.2,
    depth: 0.6,
    height: 1,
    rotation: 0,
    solid: true,
  },
  {
    id: 'basket-fifth',
    kind: 'basket',
    room: 'landing',
    x: 13.9,
    z: 2.6,
    width: 0.5,
    depth: 0.4,
    height: 0.36,
    rotation: 0,
    solid: false,
  },
  {
    id: 'stool-fifth',
    kind: 'stool',
    room: 'landing',
    x: 15.1,
    z: 1.3,
    width: 0.4,
    depth: 0.4,
    height: 0.45,
    rotation: 0,
    solid: false,
  },
  {
    id: 'plant-fifth',
    kind: 'plant',
    room: 'landing',
    x: 7.1,
    z: 0.6,
    width: 0.48,
    depth: 0.48,
    height: 0.95,
    rotation: 0,
    solid: false,
  },
  /* Where the washing drips, and what it drips onto. */
  {
    id: 'runner-fifth',
    kind: 'rug',
    room: 'landing',
    x: 11.8,
    z: 3.8,
    width: 5.6,
    depth: 1.4,
    height: 0.01,
    rotation: 0,
    solid: false,
  },
  {
    id: 'spare-basket-fifth',
    kind: 'basket',
    room: 'landing',
    x: 8.1,
    z: 3.9,
    width: 0.56,
    depth: 0.44,
    height: 0.38,
    rotation: 0,
    solid: false,
  },
]);
