/**
 * Inside The Deep End (`NIGHT_VENUES`, "Dance in the drained pool"): the old
 * public baths as a club, at the new look (`docs/ART-DIRECTION.md`).
 *
 * The drained pool is the dance floor, its lane lines lit from below. The DJ
 * plays from the high-dive platform at the deep end. The bar runs down the
 * north side under the old arches, with the bottles lit from behind; the
 * changing cubicles along the south side are velvet booths now. Glazed
 * white tile to the dado and a deep blue vault above; beams sweep, a mirror
 * ball turns over the deep end, and the room is full: dancers in the pool,
 * a queue at the bar, friends in the booths, two bar staff, the DJ and a
 * bouncer on the rope.
 *
 * Metres, in the hall's own frame: x along the length (the door at -x, the
 * dive tower at +x), z across (the bar at -z, the booths at +z), y up from
 * the deck. Drawn by `apps/client/src/world/nightlife/deepEnd/`.
 */

import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { InteriorDef, InteriorObjectDef } from '../apartment/types.js';
import { REST } from '../interactions.js';
import { MATERIAL_LIBRARY } from '../materials/library.js';

export const DEEP_END_HALL = {
  /** The room. */
  halfLength: 13,
  halfWidth: 8.5,
  wallHeight: 6.2,
  /** The barrel vault's rise above the walls. */
  vaultRise: 2.6,
  /** Glazed tile up to here, painted plaster above. */
  dadoM: 2.1,
  /** The pool: the dance floor. */
  pool: { x0: -7.5, x1: 5.5, z0: -3.6, z1: 3.6, depth: 1.15, lanes: 5, coping: 0.35 },
  /** Wide tiled steps down into the shallow end, at -x. */
  steps: { count: 4, width: 4.2 },
  /** The high-dive tower at the deep end, with the DJ on its platform. */
  tower: { x: 8.4, platformY: 2.6, platformW: 3.2, platformD: 2.6, boardM: 2.4 },
  /** The bar along the north side. */
  bar: { x0: -10.5, x1: 2.5, z: -6.6, height: 1.08, depth: 0.7, backZ: -8.25 },
  /** The booths along the south side, one per old cubicle. */
  booths: {
    x0: -10.8,
    count: 6,
    pitch: 2.5,
    z: 7.0,
    depth: 2.0,
    seatY: REST.seat.cut.cushionM,
    backY: 0.72,
    tableY: REST.cutFor.tableM,
  },
  /** The door, in the west wall. */
  door: { z: 0, width: 2.4 },
  /** Arched windows high in the long walls, dark with the night outside. */
  windows: { count: 6, sillY: 3.2, height: 2.4, width: 1.6 },
  colours: {
    tileWhite: '#e9ece8',
    grout: '#b9c2c2',
    tileAqua: '#5fb7c4',
    groutAqua: '#3f8a96',
    deck: '#cfc3ae',
    deckAlt: '#8a6a55',
    plaster: '#16233f',
    vault: '#101a30',
    stripe: '#00e5ff',
    accent: '#ff2e93',
    brass: MATERIAL_LIBRARY.brass.colour,
    barTop: '#2b1d17',
    barFront: '#3b2a22',
    velvet: '#7a1f4f',
    concrete: '#8d9094',
    rail: '#c9ced3',
    black: '#141518',
    window: '#0c1830',
    /** Back-bar bottles, lit from behind: green, amber, clear and a dark liqueur. */
    bottleGreen: '#2f7a46',
    bottleAmber: '#a8641f',
    bottleClear: '#cfe0e4',
    bottleDark: '#3b2357',
    /** The old pool's lifebuoys on the walls, and the lit exit sign over the door. */
    buoyRed: '#d8402e',
    buoyWhite: '#f1eee6',
    exit: '#27d46c',
    /** The DJ's laptop screen. */
    screen: '#9fd6ff',
  },
  /** The light: dark room, coloured pools, warm bar. */
  light: {
    ambient: '#2a3150',
    ambientStrength: 1.15,
    /** Coloured washes over the pool, cyan and pink, and the warm bar. */
    washes: [
      { at: [-4, 4.6, -1.6], colour: '#00e5ff', intensity: 26, reach: 11 },
      { at: [1, 4.6, 1.6], colour: '#ff2e93', intensity: 26, reach: 11 },
      /* Behind the tower as well: whoever walks round it is seen to the end wall. */
      { at: [9.6, 4.2, 0], colour: '#a48cff', intensity: 34, reach: 13 },
      /* The DJ, lit from the front so the face reads from the floor. */
      { at: [5.6, 4.0, 0], colour: '#ffd9b0', intensity: 8, reach: 5 },
      { at: [-7, 2.8, -6.4], colour: '#ffb46b', intensity: 12, reach: 7 },
      { at: [-1, 2.8, -6.4], colour: '#ffb46b', intensity: 12, reach: 7 },
      /* The door's own lamp: whoever stands at the pool's edge has a lit face, and not only a lit head. */
      { at: [-11.4, 2.0, -0.4], colour: '#ffd2a0', intensity: 11, reach: 7 },
      { at: [-6, 2.4, 6.6], colour: '#ff8ab8', intensity: 3, reach: 5 },
      { at: [1.5, 2.4, 6.6], colour: '#ffb07a', intensity: 3, reach: 5 },
      /* Uplights warming the vault, so the roof reads instead of going black. */
      { at: [-8, 5.8, 0], colour: '#3a7bd5', intensity: 16, reach: 12 },
      { at: [6, 5.8, 0], colour: '#a04ad8', intensity: 16, reach: 12 },
    ],
    /** Moving heads: beams that sweep the floor, by the music's clock. */
    beams: {
      count: 6,
      lengthM: 9,
      radiusM: 0.7,
      sweepHz: 0.11,
      strength: 0.32,
      colours: ['#00e5ff', '#ff2e93', '#ffffff'],
    },
    mirrorBall: { at: [2, 5.6, 0], radius: 0.38, turnHz: 0.08 },
  },
} as const;

/** Somebody in the room, doing their part of the night. */
export interface ClubPerson {
  readonly id: string;
  readonly model: CharacterId;
  readonly x: number;
  /** Feet height: the pool floor is below the deck, the DJ above it. */
  readonly y: number;
  readonly z: number;
  /** Degrees: 0 faces +Z, 90 faces +X. */
  readonly facingDeg: number;
  readonly clip: CharacterClip;
  /** Sat down: the top of what he is on, over his floor, metres. */
  readonly seatY?: number;
}

/**
 * The bench down a booth's left side, across to its table: a regular's place.
 * The end of the back bench is the player's.
 */
const SIDE_BENCH = { from: 0.13, to: 0.63, near: 1.55, far: 0.65 } as const;

/** A regular on the side bench of booth `n`, his front to the table. */
function inBooth(n: number, model: CharacterId, clip: CharacterClip): ClubPerson {
  const { x0, pitch, seatY } = DEEP_END_HALL.booths;
  const { from, to, near, far } = SIDE_BENCH;
  return {
    id: `booth-${String(n)}`,
    model,
    x: x0 + (n - 1) * pitch + (from + to) / 2,
    y: 0,
    z: DEEP_END_HALL.halfWidth - (near + far) / 2,
    facingDeg: 90,
    clip,
    seatY,
  };
}

const FLOOR = -DEEP_END_HALL.pool.depth;

/**
 * Dancers on the pool floor, spread through it and turned towards the DJ.
 *
 * No delivery rider in here: his crash helmet and jacket are his look, and
 * under coloured light they read as a green raccoon with no face, on the
 * floor and at the bar alike. The nurse and the shopkeeper are out instead.
 */
const DANCERS: readonly ClubPerson[] = (
  [
    ['student', -5.6, -1.8, 80, 'dance'],
    ['influencer', -4.4, 1.6, 110, 'dance'],
    ['musician', -3.2, -0.4, 70, 'cheer'],
    ['techbro', -2.2, 2.4, 95, 'dance'],
    ['nurse', -1.4, -2.4, 60, 'dance'],
    ['server', -0.4, 0.8, 90, 'cheer'],
    ['cryptodegen', 0.8, -1.2, 75, 'dance'],
    ['shopkeeper', 1.6, 2.0, 100, 'dance'],
    ['banker', 2.6, -2.6, 85, 'dance'],
    ['student', 3.4, 0.2, 90, 'cheer'],
    ['influencer', -6.2, 0.6, 85, 'dance'],
    ['techbro', 4.2, 2.6, 110, 'dance'],
    ['musician', -5.0, 2.8, 100, 'dance'],
    ['shopkeeper', -3.8, -2.9, 70, 'cheer'],
    ['student', -1.0, 2.9, 110, 'dance'],
    ['banker', 0.2, -3.0, 80, 'dance'],
    ['server', 2.0, -0.2, 90, 'dance'],
    ['nurse', 3.0, -1.6, 95, 'cheer'],
    ['cryptodegen', -2.6, 1.0, 85, 'dance'],
    ['influencer', 4.6, -0.8, 100, 'dance'],
  ] as const
).map(([model, x, z, facingDeg, clip], i) => ({
  id: `dancer-${String(i + 1)}`,
  model,
  x,
  y: FLOOR,
  z,
  facingDeg,
  clip,
}));

export const DEEP_END_PEOPLE: readonly ClubPerson[] = [
  ...DANCERS,
  /* The DJ on the high-dive platform, facing down the pool. */
  { id: 'dj', model: 'musician', x: 8.6, y: 2.6, z: 0, facingDeg: 270, clip: 'dance' },
  /* Bar staff behind the counter, facing the room. */
  { id: 'bar-1', model: 'server', x: -7.2, y: 0, z: -7.6, facingDeg: 0, clip: 'hand-over' },
  { id: 'bar-2', model: 'cook', x: -1.6, y: 0, z: -7.6, facingDeg: 0, clip: 'talk' },
  /* At the bar, waiting to be served. */
  { id: 'bar-pax-1', model: 'banker', x: -6.6, y: 0, z: -5.6, facingDeg: 180, clip: 'talk' },
  { id: 'bar-pax-2', model: 'student', x: -4.2, y: 0, z: -5.7, facingDeg: 170, clip: 'laugh' },
  { id: 'bar-pax-3', model: 'shopkeeper', x: 0.4, y: 0, z: -5.6, facingDeg: 20, clip: 'listen' },
  /* In the booths. */
  inBooth(1, 'influencer', 'seated-talk'),
  inBooth(3, 'techbro', 'seated-argue'),
  inBooth(5, 'cryptodegen', 'seated-sip'),
  /* The bouncer on the rope at the booths' end, arms folded. */
  { id: 'bouncer', model: 'caretaker', x: 3.6, y: 0, z: 5.8, facingDeg: 250, clip: 'hands-hips' },
  /* Collecting glasses round the deck. */
  { id: 'glass-collector', model: 'server', x: -9.4, y: 0, z: -3.6, facingDeg: 60, clip: 'carry' },
];

/** Where the camera stands for the club's shots, and where five friends can stand. */
export const DEEP_END_FILM = {
  /** From the door end, over the pool to the DJ on the tower. */
  wide: { pos: [-11.6, 3.4, 5.6], look: [4, 0.6, -0.6] },
  /** The roommates' spot on the deck at the pool's edge, and the dance-off in the shallow end. */
  deckSpot: { x: -8.6, z: -1.6 },
  danceOff: { x: -5.6, y: FLOOR, z: 0 },
  /** The bar, from its end. */
  bar: { pos: [-11.8, 1.6, -4.4], look: [-3, 1.1, -6.8] },
} as const;

/* ------------------------------------------------------------ as a place */

/** The hall's frame against the plan's: the plan's corner is the hall's (-halfLength, -halfWidth). */
export const DEEP_END_OFFSET = { x: DEEP_END_HALL.halfLength, z: DEEP_END_HALL.halfWidth } as const;

const PLAN_W = DEEP_END_HALL.halfLength * 2;
const PLAN_D = DEEP_END_HALL.halfWidth * 2;
const OX = DEEP_END_OFFSET.x;
const OZ = DEEP_END_OFFSET.z;

/** The way back out to the square: the door in the west wall. */
export const DEEP_END_DOOR_ID = 'deep-end-door-square';

/**
 * What a raccoon cannot walk through, in plan metres. The room is drawn by
 * the client's own hall (`DeepEndHall`), not the interior kit, so these are
 * the furniture's footprints only: the pool (its coping is the edge you
 * dance on), the bar and its stools, the booths, the dive tower with its
 * speakers, and the rope.
 */
function block(
  id: string,
  kind: InteriorObjectDef['kind'],
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: number,
): InteriorObjectDef {
  return {
    id: `deep-end-${id}`,
    kind,
    room: 'deep-end-hall',
    x: OX + (x0 + x1) / 2,
    z: OZ + (z0 + z1) / 2,
    width: x1 - x0,
    depth: z1 - z0,
    height,
    rotation: 0,
    solid: true,
  };
}

const P = DEEP_END_HALL.pool;
const BAR = DEEP_END_HALL.bar;
const TOWER = DEEP_END_HALL.tower;

/** A booth's bench as the hall draws it (`booths` in the client's `hallParts.ts`). */
const BENCH = { depth: 0.55, height: DEEP_END_HALL.booths.backY } as const;

/**
 * The booths, piece by piece: a wall each side, the bench down the left, the
 * table, and the back bench. They were one solid box said to be a seat, so the
 * key sat him in the air inside it with his face to the wall. The free end of
 * the back bench, beside the table, is where he can walk in and sit down.
 */
function boothPieces(): InteriorObjectDef[] {
  const { x0, count, pitch, depth, seatY, tableY } = DEEP_END_HALL.booths;
  const back = DEEP_END_HALL.halfWidth;
  const out: InteriorObjectDef[] = [];
  for (let i = 0; i < count; i += 1) {
    const left = x0 + i * pitch;
    const n = String(i + 1);
    const end = left + pitch;
    out.push(
      block(`booth-wall-${n}`, 'rope-barrier', left - 0.06, left + 0.06, back - depth, back, 1.6),
      block(
        `booth-side-${n}`,
        'rope-barrier',
        left + SIDE_BENCH.from,
        left + SIDE_BENCH.to,
        back - SIDE_BENCH.near,
        back,
        seatY,
      ),
      block(
        `booth-table-${n}`,
        'rope-barrier',
        left + pitch / 2 - 0.38,
        left + pitch / 2 + 0.38,
        back - 1.63,
        back - 0.87,
        tableY,
      ),
      {
        ...block(
          `booth-bench-${n}`,
          'banquette',
          end - 0.95,
          end - 0.15,
          back - 0.05 - BENCH.depth,
          back - 0.05,
          BENCH.height,
        ),
        rotation: 180,
        restAt: [
          {
            x: OX + end - 0.55,
            z: OZ + back - 0.05 - BENCH.depth / 2,
            surfaceY: seatY,
            facing: 180,
            pose: 'sit',
          },
        ],
      },
    );
  }
  return out;
}

export const DEEP_END_INTERIOR: InteriorDef = {
  id: 'the-deep-end',
  name: 'The Deep End',
  width: PLAN_W,
  depth: PLAN_D,
  cellSize: 0.25,
  rooms: [
    {
      id: 'deep-end-hall',
      name: 'The baths',
      x: [0, PLAN_W],
      z: [0, PLAN_D],
      floor: 'tile',
      warmth: 'warm',
    },
  ],
  walls: [
    { id: 'deep-end-north', from: [0, 0], to: [PLAN_W, 0], kind: 'exterior', thickness: 0.3 },
    {
      id: 'deep-end-south',
      from: [0, PLAN_D],
      to: [PLAN_W, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
    },
    {
      id: 'deep-end-east',
      from: [PLAN_W, 0],
      to: [PLAN_W, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
    },
    {
      id: 'deep-end-west',
      from: [0, 0],
      to: [0, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
      openings: [{ at: OZ, width: DEEP_END_HALL.door.width }],
    },
  ],
  objects: [
    block(
      'pool',
      'rope-barrier',
      P.x0 - P.coping,
      P.x1 + P.coping,
      P.z0 - P.coping,
      P.z1 + P.coping,
      0.1,
    ),
    block(
      'bar',
      'bar-counter',
      BAR.x0,
      BAR.x1,
      BAR.backZ - 0.25,
      BAR.z + BAR.depth / 2 + 0.75,
      BAR.height,
    ),
    ...boothPieces(),
    block('tower', 'dj-booth', TOWER.x - 1.6, TOWER.x + 2.2, -3.1, 3.1, TOWER.platformY),
    block('rope', 'rope-barrier', 2.5, 4.7, 5.25, 5.55, 0.95),
    {
      id: DEEP_END_DOOR_ID,
      kind: 'door',
      room: 'deep-end-hall',
      x: 0.16,
      z: OZ,
      width: 0.12,
      depth: DEEP_END_HALL.door.width,
      height: 2.6,
      rotation: 0,
      solid: false,
      interactAt: { x: 1.1, z: OZ, facing: 270 },
    },
  ],
  spawnPoints: [{ x: 1.4, z: OZ }],
};
