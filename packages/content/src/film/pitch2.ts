/**
 * Pitch film 2, "Out in the World" (`docs/pitch/VO-film2.md`): the shot list.
 *
 * A travelling comedy: Number 14 at dusk in the snow, a taxi five raccoons
 * do not fit in, the airport (check-in, security, the gate, boarding), a
 * night out in Lampside, and home again. Calm, beautiful moments, broken by
 * raccoons. "Slow is smooth. Smooth is fast. But living with these raccoons
 * is never smooth."
 *
 * Each shot is played on its own page (`tools/film/render-pitch2.ts`): the
 * page is opened with the shot's query, the film waits until the world has
 * loaded, then its clock is stepped a frame at a time. Every number a shot
 * needs is here: the camera's keys, the scene's beats and marks, the film's
 * own props and what the actors do beyond the beats (a lift onto a seat, a
 * clip a beat has no word for, getting into a car).
 *
 * Comedy library (`docs/founder/COMEDY-LIBRARY.md`): #109 the overpacked
 * suitcase, #110 airport panic, #125 the unexpected power nap, #124 the
 * embarrassing dance and #112 the holiday photographer.
 */

import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { FilmKey } from '../city/film.js';
import {
  at,
  catchCam,
  does,
  face,
  go,
  look,
  mark,
  pause,
  say,
  shout,
  sting,
  withPrev,
} from '../comedy/beats.js';
import type { SceneScriptDef } from '../comedy/script.js';
import type { BitBeat, BitRole } from '../comedy/types.js';

/** Which world a shot is played in. */
export type Pitch2Stage = 'card' | 'street' | 'airport' | 'quarter' | 'play';

/** A scene the film directs: the comedy library's beats on marks of its own. */
export interface Pitch2Scene extends Pick<SceneScriptDef, 'cast' | 'marks' | 'entrances'> {
  readonly roles: Readonly<Record<BitRole, CharacterId>>;
  readonly beats: readonly BitBeat[];
  /** Seconds into the shot the first beat plays. */
  readonly fromS: number;
}

/** What an actor does beyond the beats, for a stretch of the shot. */
export interface Pitch2Acting {
  readonly who: CharacterId;
  readonly fromS: number;
  readonly toS: number;
  /** A clip no beat names: asleep on the seats, dancing, a hug. */
  readonly clip?: CharacterClip;
  /** Metres off the floor: lying across the gate seats. */
  readonly lift?: number;
  /** Stood here instead of where the beats put them, facing in degrees (0 is +Z, 90 is +X). */
  readonly at?: { readonly x: number; readonly z: number; readonly facingDeg: number };
  /** Gone from sight: in the car. */
  readonly hidden?: boolean;
}

export type Pitch2PropKind =
  | 'check-case'
  | 'case-open'
  | 'dumbbell'
  | 'burrito'
  | 'scale-red'
  | 'arch-alarm'
  | 'flash'
  | 'bag';

/** One of the film's own props, shown for a stretch of the shot. */
export interface Pitch2Prop {
  readonly kind: Pitch2PropKind;
  readonly fromS: number;
  readonly toS: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw?: number;
  readonly colour?: string;
  /** Carried: in front of this actor's chest instead of at x, y, z. */
  readonly heldBy?: CharacterId;
}

/** The taxi: the street's best modelled car, with a rear door that opens. */
export interface Pitch2Taxi {
  readonly model: string;
  readonly colour: string;
  readonly x: number;
  readonly z: number;
  /** Heading in radians; the car's nose is its +Z. */
  readonly yaw: number;
  /** Stretches the rear door stands open, seconds, and how far it swings, radians. */
  readonly doorOpen: readonly (readonly [number, number])[];
  readonly doorSwing: number;
  /** Moments the car dips on its springs as somebody squeezes in. */
  readonly dips: readonly number[];
  /** The tail caught in the door: shown from, to. */
  readonly tail: readonly [number, number];
  /** Pulls away at, and how far it has gone by the end of the shot, metres. */
  readonly pullAtS: number;
  readonly pullM: number;
}

/** A thumb on the screen in a gameplay shot: where, and the stick's lean. */
export interface Pitch2Touch {
  readonly fromS: number;
  readonly toS: number;
  /** The stick's lean, -1 to 1: x right, y down the screen. */
  readonly stick?: readonly [number, number];
  /** A tap on a control, by test id. */
  readonly tap?: string;
}

export interface Pitch2Shot {
  readonly id: string;
  readonly stage: Pitch2Stage;
  readonly seconds: number;
  /** Added to the page's query: the place, the hour, the season, the view. */
  readonly query: string;
  /** The page the shot is played on, under the client's root. */
  readonly page: string;
  readonly camera?: readonly FilmKey[];
  readonly scene?: Pitch2Scene;
  readonly acting?: readonly Pitch2Acting[];
  readonly props?: readonly Pitch2Prop[];
  readonly taxi?: Pitch2Taxi;
  /** No passer-by is drawn in here, metres: the stage the shot plays on. */
  readonly keepOut?: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  /** A card's lines, top to bottom. */
  readonly card?: readonly string[];
  /** A gameplay shot's thumbs. */
  readonly touches?: readonly Pitch2Touch[];
}

/** The five voiced raccoons, by the slots every scene uses. */
const ROLES: Readonly<Record<BitRole, CharacterId>> = {
  culprit: 'gymbro',
  owner: 'nightowl',
  witness: 'billpayer',
  authority: 'boss',
  bystander: 'freeloader',
};

const DEG = Math.PI / 180;

/* ------------------------------------------------------------ the street */

/** The south pavement of the Row outside Number 14 (`STREET_SCENE`), and its kerb. */
const PAVE_Z = 18.75;
const DOOR_X = -18.3;
const DOOR_Z = 16.65;
const KERB_CAR_Z = 21.5;
const TAXI_X = -14.6;
/** Where the taxi's rear door is, on the pavement side, and where you stand to get in. */
const DOOR_IN = { x: TAXI_X - 0.25, z: KERB_CAR_Z - 1.25 };

const STREET_DUSK: Pitch2Shot = {
  id: 'street-dusk',
  stage: 'street',
  page: 'index.html',
  seconds: 12,
  query: 'debug=1&hour=17.1&season=winter',
  keepOut: { minX: -30, maxX: 4, minZ: PAVE_Z - 3, maxZ: PAVE_Z + 4 },
  camera: [
    { t: 0, pos: [-36, 8.5, 29], look: [-20, 2.2, 17] },
    { t: 5, pos: [-26, 3.4, 25.5], look: [-18.6, 1.4, 17.8] },
    { t: 8.5, pos: [-20.2, 1.6, 22.4], look: [-18.4, 1.05, 18.0] },
    { t: 12, pos: [-19.0, 1.25, 20.8], look: [-18.3, 0.95, 18.0] },
  ],
  scene: {
    fromS: 1,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: -15.6, z: PAVE_Z - 0.1, facingDeg: 280 } },
      { character: 'billpayer', start: { x: -20.6, z: PAVE_Z + 0.2, facingDeg: 80 } },
      { character: 'nightowl', start: { x: -21.6, z: PAVE_Z - 0.3, facingDeg: 70 } },
      { character: 'gymbro', start: { x: DOOR_X, z: DOOR_Z + 0.2, facingDeg: 0 } },
      { character: 'freeloader', start: { x: DOOR_X, z: DOOR_Z + 0.2, facingDeg: 0 } },
    ],
    marks: {
      'room:door#gymbro': { x: DOOR_X, z: DOOR_Z + 0.2, facingDeg: 0 },
      'room:door#freeloader': { x: DOOR_X, z: DOOR_Z + 0.2, facingDeg: 0 },
    },
    entrances: {
      gymbro: { x: DOOR_X - 0.1, z: PAVE_Z - 0.4, facingDeg: 20 },
      freeloader: { x: DOOR_X + 0.9, z: PAVE_Z - 0.6, facingDeg: 250 },
    },
    beats: [
      { ...does('authority', 'phone-call'), ms: 2600 },
      withPrev(say('authority', 'Taxi is outside. Everybody out. Now.')),
      { beat: 'enter', who: 'culprit', from: at.room('door'), ms: 1800 },
      withPrev(face('culprit', 'smug')),
      say('culprit', 'Packed light. Forty kilos of light.'),
      look('witness', 'culprit'),
      withPrev(face('witness', 'wide')),
      { beat: 'enter', who: 'bystander', from: at.room('door'), ms: 1400 },
      say('bystander', 'I packed snacks. Only snacks.'),
      withPrev(face('owner', 'sleepy')),
      { ...does('owner', 'yawn'), ms: 1400 },
    ],
  },
  props: [
    {
      kind: 'check-case',
      fromS: 0,
      toS: 12,
      x: 0,
      y: 0,
      z: 0,
      colour: '#8c3b32',
      heldBy: 'gymbro',
    },
    { kind: 'bag', fromS: 0, toS: 12, x: -21.0, y: 0, z: PAVE_Z + 0.75, yaw: 0.3, colour: '#2f4a5c' },
    { kind: 'bag', fromS: 0, toS: 12, x: -20.1, y: 0, z: PAVE_Z + 0.8, yaw: -0.2, colour: '#b99460' },
    { kind: 'bag', fromS: 0, toS: 12, x: -15.0, y: 0, z: PAVE_Z + 0.55, yaw: 0.1, colour: '#3e5e4a' },
  ],
};

const TAXI: Pitch2Shot = {
  id: 'taxi',
  stage: 'street',
  page: 'index.html',
  seconds: 19,
  query: 'debug=1&hour=17.25&season=winter',
  keepOut: { minX: -30, maxX: 4, minZ: PAVE_Z - 3, maxZ: PAVE_Z + 4 },
  camera: [
    { t: 0, pos: [-10.5, 1.9, 24.6], look: [-15.2, 1.0, 20.4] },
    { t: 7, pos: [-12.2, 1.55, 25.0], look: [-15.0, 0.95, 20.6] },
    { t: 11.5, pos: [-13.6, 1.25, 23.9], look: [-14.9, 0.85, 20.9] },
    { t: 15, pos: [-12.8, 1.6, 25.6], look: [-14.6, 1.0, 21.3] },
    { t: 19, pos: [-6.5, 2.6, 26.8], look: [-4, 1.0, 21.5] },
  ],
  taxi: {
    model: 'kiri10',
    colour: '#e2b13a',
    x: TAXI_X,
    z: KERB_CAR_Z,
    yaw: 90 * DEG,
    doorOpen: [
      [0.6, 10.9],
      [12.1, 12.7],
    ],
    doorSwing: 1.05,
    dips: [5.1, 6.3, 7.5, 8.9, 10.5],
    tail: [11.0, 12.4],
    pullAtS: 15.6,
    pullM: 16,
  },
  scene: {
    fromS: 0.4,
    roles: ROLES,
    cast: [
      { character: 'gymbro', start: { x: DOOR_IN.x - 1.4, z: PAVE_Z + 0.2, facingDeg: 90 } },
      { character: 'nightowl', start: { x: DOOR_IN.x - 2.4, z: PAVE_Z + 0.5, facingDeg: 90 } },
      { character: 'billpayer', start: { x: DOOR_IN.x - 3.2, z: PAVE_Z + 0.1, facingDeg: 90 } },
      { character: 'boss', start: { x: DOOR_IN.x + 1.2, z: PAVE_Z + 0.4, facingDeg: 270 } },
      { character: 'freeloader', start: { x: DOOR_IN.x - 4.2, z: PAVE_Z + 0.3, facingDeg: 90 } },
    ],
    marks: {
      'room:in#gymbro': { x: DOOR_IN.x, z: DOOR_IN.z, facingDeg: 0 },
      'room:in#nightowl': { x: DOOR_IN.x, z: DOOR_IN.z, facingDeg: 0 },
      'room:in#billpayer': { x: DOOR_IN.x, z: DOOR_IN.z, facingDeg: 0 },
      'room:in#boss': { x: DOOR_IN.x, z: DOOR_IN.z, facingDeg: 0 },
      'room:in#freeloader': { x: DOOR_IN.x, z: DOOR_IN.z, facingDeg: 0 },
    },
    entrances: {},
    beats: [
      face('culprit', 'smug'),
      shout('culprit', 'Shotgun!'),
      look('owner', 'culprit'),
      withPrev(face('owner', 'cross')),
      say('owner', 'It is a taxi. There is no shotgun.'),
      { ...go('culprit', at.room('in'), 'run'), ms: 900 },
      { ...go('owner', at.room('in'), 'walk'), ms: 1200 },
      { ...go('witness', at.room('in'), 'walk'), ms: 1200 },
      { ...go('authority', at.room('in'), 'walk'), ms: 1300 },
      say('bystander', 'Budge up. Budge up!'),
      { ...go('bystander', at.room('in'), 'walk'), ms: 1100 },
      sting('alarm'),
      shout('bystander', 'My tail!'),
      pause(1100),
      say('authority', 'GPS says we have arrived.'),
      say('witness', 'We have not moved.'),
    ],
  },
  acting: [
    { who: 'gymbro', fromS: 5.1, toS: 19, hidden: true },
    { who: 'nightowl', fromS: 6.3, toS: 19, hidden: true },
    { who: 'billpayer', fromS: 7.5, toS: 19, hidden: true },
    { who: 'boss', fromS: 8.9, toS: 19, hidden: true },
    { who: 'freeloader', fromS: 10.5, toS: 19, hidden: true },
  ],
};

const DRIVE: Pitch2Shot = {
  id: 'drive',
  stage: 'street',
  page: 'index.html',
  seconds: 7,
  query: 'debug=1&hour=17.4&season=winter',
  camera: [
    { t: 0, pos: [-2, 1.2, 19.6], look: [-8, 1.0, 21.5] },
    { t: 3.5, pos: [2.5, 1.6, 19.4], look: [6, 1.0, 21.5] },
    { t: 7, pos: [4, 3.4, 19.2], look: [30, 2.0, 21.5] },
  ],
  taxi: {
    model: 'kiri10',
    colour: '#e2b13a',
    x: -14,
    z: KERB_CAR_Z + 1.8,
    yaw: 90 * DEG,
    doorOpen: [],
    doorSwing: 0,
    dips: [],
    tail: [0, 0],
    pullAtS: 0,
    pullM: 44,
  },
};

/* ----------------------------------------------------------- the airport */

const HALL: Pitch2Shot = {
  id: 'airport-hall',
  stage: 'airport',
  page: 'index.html',
  seconds: 9,
  query: 'at=airport&debug=1&hour=17.6',
  camera: [
    { t: 0, pos: [14.5, 3.6, 32.5], look: [2.5, 2.0, 24.5] },
    { t: 4.5, pos: [13.2, 2.9, 30.0], look: [5.0, 1.6, 17.5] },
    { t: 9, pos: [12.0, 2.4, 27.5], look: [14.0, 2.4, 10.0] },
  ],
  scene: {
    fromS: 0.5,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: 6.6, z: 33.2, facingDeg: 180 } },
      { character: 'billpayer', start: { x: 7.4, z: 33.6, facingDeg: 180 } },
      { character: 'gymbro', start: { x: 6.2, z: 34.2, facingDeg: 180 } },
      { character: 'nightowl', start: { x: 7.8, z: 34.6, facingDeg: 180 } },
      { character: 'freeloader', start: { x: 7.0, z: 35.0, facingDeg: 180 } },
    ],
    marks: {
      'room:hall#boss': { x: 6.4, z: 26.4, facingDeg: 200 },
      'room:hall#billpayer': { x: 7.4, z: 26.9, facingDeg: 180 },
      'room:hall#gymbro': { x: 5.6, z: 27.6, facingDeg: 160 },
      'room:hall#nightowl': { x: 8.4, z: 27.8, facingDeg: 190 },
      'room:hall#freeloader': { x: 7.0, z: 28.4, facingDeg: 180 },
    },
    entrances: {},
    beats: [
      { ...go('authority', at.room('hall')), ms: 5200 },
      withPrev({ ...go('witness', at.room('hall')), ms: 5200 }),
      withPrev({ ...go('culprit', at.room('hall')), ms: 5600 }),
      withPrev({ ...go('owner', at.room('hall')), ms: 5800 }),
      withPrev({ ...go('bystander', at.room('hall')), ms: 6000 }),
      say('authority', 'Gate closes in forty minutes. Stay together.'),
    ],
  },
  props: [{ kind: 'check-case', fromS: 0, toS: 9, x: 0, y: 0, z: 0, colour: '#8c3b32', heldBy: 'gymbro' }],
};

/** Desk 2's scale (`terminal.ts`, `air-desk-2`): the passenger's side. */
const SCALE = { x: 7.04, y: 0.34, z: 17.45 };

const CHECKIN: Pitch2Shot = {
  id: 'checkin',
  stage: 'airport',
  page: 'index.html',
  seconds: 17,
  query: 'at=airport-checkin&debug=1&hour=17.7',
  camera: [
    { t: 0, pos: [9.6, 1.7, 21.6], look: [6.8, 0.9, 17.8] },
    { t: 5, pos: [8.9, 1.25, 20.0], look: [7.2, 0.95, 18.2] },
    { t: 8, pos: [7.9, 1.05, 19.5], look: [7.6, 1.0, 18.3] },
    { t: 12, pos: [9.4, 1.35, 21.0], look: [7.0, 0.8, 18.0] },
    { t: 17, pos: [8.2, 1.2, 20.0], look: [7.0, 0.95, 18.4] },
  ],
  scene: {
    fromS: 0.4,
    roles: ROLES,
    cast: [
      { character: 'gymbro', start: { x: 7.6, z: 18.45, facingDeg: 200 } },
      { character: 'billpayer', start: { x: 6.2, z: 18.9, facingDeg: 160 } },
      { character: 'boss', start: { x: 5.4, z: 19.1, facingDeg: 140 } },
      { character: 'nightowl', start: { x: 8.6, z: 19.0, facingDeg: 230 } },
      { character: 'freeloader', start: { x: 8.4, z: 19.9, facingDeg: 210 } },
    ],
    marks: {},
    entrances: {},
    beats: [
      face('culprit', 'smug'),
      sting('alarm'),
      look('witness', 'culprit'),
      withPrev(face('witness', 'wide')),
      say('witness', 'Forty-two kilos. The limit is twenty-three.'),
      catchCam('culprit'),
      withPrev(face('culprit', 'smug')),
      say('culprit', 'It is not overweight. It is muscle.'),
      { ...does('authority', 'facepalm'), ms: 1500 },
      withPrev(say('authority', 'Open it.')),
      { ...does('culprit', 'shrug'), ms: 2600 },
      withPrev(face('culprit', 'guilty')),
      look('owner', 'culprit'),
      withPrev(mark('owner', 'exclaim')),
      say('bystander', 'Is that a dumbbell? Is that four dumbbells?'),
      say('culprit', 'Travel size.'),
      { ...does('witness', 'facepalm'), ms: 1600 },
    ],
  },
  acting: [{ who: 'gymbro', fromS: 9.2, toS: 12.2, clip: 'hand-over' }],
  props: [
    { kind: 'check-case', fromS: 0, toS: 9.0, x: SCALE.x, y: SCALE.y, z: SCALE.z, yaw: 0, colour: '#8c3b32' },
    { kind: 'case-open', fromS: 9.0, toS: 17, x: SCALE.x, y: SCALE.y, z: SCALE.z, yaw: 0, colour: '#8c3b32' },
    { kind: 'scale-red', fromS: 1.0, toS: 12.6, x: SCALE.x, y: 0.52, z: SCALE.z + 0.4 },
    { kind: 'dumbbell', fromS: 9.8, toS: 17, x: 7.9, y: 0, z: 18.1, yaw: 0.4 },
    { kind: 'dumbbell', fromS: 10.6, toS: 17, x: 8.2, y: 0, z: 18.35, yaw: 1.2 },
    { kind: 'dumbbell', fromS: 11.4, toS: 17, x: 7.75, y: 0, z: 18.55, yaw: 2.1 },
    { kind: 'dumbbell', fromS: 12.2, toS: 17, x: 8.05, y: 0.12, z: 18.3, yaw: 0.8 },
  ],
};

/** The walk-through arch (`air-arch`): the passage runs along X. */
const ARCH = { x: 19.8, z: 20.3 };

const SECURITY: Pitch2Shot = {
  id: 'security',
  stage: 'airport',
  page: 'index.html',
  seconds: 15,
  query: 'at=airport-security&debug=1&hour=17.8',
  camera: [
    { t: 0, pos: [22.6, 1.6, 22.6], look: [19.6, 1.1, 20.2] },
    { t: 6, pos: [21.8, 1.3, 21.6], look: [20.0, 1.05, 20.3] },
    { t: 9.5, pos: [21.0, 1.15, 20.9], look: [20.3, 1.05, 20.3] },
    { t: 15, pos: [22.8, 1.5, 22.2], look: [19.8, 1.0, 20.0] },
  ],
  scene: {
    fromS: 0.3,
    roles: { ...ROLES, culprit: 'freeloader', bystander: 'gymbro' },
    cast: [
      { character: 'freeloader', start: { x: 17.8, z: ARCH.z, facingDeg: 90 } },
      { character: 'nightowl', start: { x: 21.6, z: ARCH.z + 0.9, facingDeg: 250 } },
      { character: 'boss', start: { x: 22.2, z: ARCH.z - 0.5, facingDeg: 270 } },
      { character: 'billpayer', start: { x: 17.0, z: ARCH.z + 0.4, facingDeg: 90 } },
      { character: 'gymbro', start: { x: 16.6, z: ARCH.z - 0.3, facingDeg: 90 } },
    ],
    marks: {
      'room:arch#freeloader': { x: ARCH.x + 0.1, z: ARCH.z, facingDeg: 90 },
      'room:out#freeloader': { x: ARCH.x + 1.1, z: ARCH.z, facingDeg: 90 },
    },
    entrances: {},
    beats: [
      { ...go('culprit', at.room('arch'), 'sneak'), ms: 2200 },
      withPrev(face('culprit', 'smug')),
      sting('alarm'),
      { beat: 'freeze', who: 'culprit', ms: 1400 },
      withPrev(face('culprit', 'guilty')),
      look('owner', 'culprit'),
      withPrev(look('authority', 'culprit')),
      say('owner', 'Again?'),
      { ...go('culprit', at.room('out')), ms: 900 },
      { ...does('culprit', 'sniff'), ms: 1400 },
      say('culprit', 'Foil is a food group.'),
      catchCam('culprit'),
      withPrev(face('culprit', 'chewing')),
      say('bystander', 'He has one in each sock too.'),
      { ...does('authority', 'facepalm'), ms: 1600 },
    ],
  },
  props: [
    { kind: 'arch-alarm', fromS: 2.5, toS: 5.4, x: ARCH.x, y: 2.15, z: ARCH.z },
    { kind: 'burrito', fromS: 6.0, toS: 15, x: 0, y: 0, z: 0, heldBy: 'freeloader' },
  ],
};

/** Gate row three (`air-gate-row-3`): six metres of seats at x 34 to 40, facing the glass. */
const ROW = { x: 37, z: 18.4, seatY: 0.46 };

const GATE: Pitch2Shot = {
  id: 'gate',
  stage: 'airport',
  page: 'index.html',
  seconds: 16,
  query: 'at=airport-gate&debug=1&hour=18',
  camera: [
    { t: 0, pos: [33.2, 1.5, 16.0], look: [37.2, 0.7, 18.4] },
    { t: 5.5, pos: [35.2, 1.0, 16.9], look: [36.6, 0.75, 18.4] },
    { t: 10, pos: [34.0, 1.45, 16.2], look: [37.4, 0.8, 18.6] },
    { t: 16, pos: [33.0, 1.7, 15.6], look: [38.6, 0.9, 18.2] },
  ],
  scene: {
    fromS: 0.6,
    roles: ROLES,
    cast: [
      { character: 'nightowl', start: { x: ROW.x - 0.9, z: ROW.z, facingDeg: 270 } },
      { character: 'gymbro', start: { x: ROW.x - 2.5, z: ROW.z - 0.9, facingDeg: 70 } },
      { character: 'billpayer', start: { x: ROW.x + 1.8, z: ROW.z - 1.0, facingDeg: 90 } },
      { character: 'boss', start: { x: ROW.x + 2.6, z: ROW.z - 1.2, facingDeg: 250 } },
      { character: 'freeloader', start: { x: ROW.x - 3.2, z: ROW.z - 1.5, facingDeg: 60 } },
    ],
    marks: {},
    entrances: {},
    beats: [
      mark('owner', 'zzz'),
      withPrev(face('owner', 'sleepy')),
      { ...does('culprit', 'film'), ms: 3200 },
      withPrev(face('culprit', 'happy')),
      say('owner', '...and that is why the cereal was mine.', 'whisper'),
      mark('owner', 'zzz'),
      say('culprit', 'This is going in the group chat.'),
      look('witness', 'authority'),
      shout('witness', 'They are boarding. Boarding! Wake him up!'),
      { ...does('authority', 'blow-whistle'), ms: 1200 },
      withPrev(sting('alarm')),
      face('owner', 'wide'),
      withPrev(mark('owner', 'exclaim')),
      catchCam('owner'),
      say('owner', 'I was resting my eyes. All of them.'),
    ],
  },
  acting: [
    {
      who: 'nightowl',
      fromS: 0,
      toS: 12.2,
      clip: 'sleep-sofa',
      lift: ROW.seatY,
      at: { x: ROW.x - 0.9, z: ROW.z, facingDeg: 270 },
    },
    { who: 'nightowl', fromS: 12.2, toS: 13.2, clip: 'react-jump' },
  ],
};

const BOARDING: Pitch2Shot = {
  id: 'boarding',
  stage: 'airport',
  page: 'index.html',
  seconds: 9,
  query: 'at=airport-gate&debug=1&hour=18.2',
  camera: [
    { t: 0, pos: [37.5, 1.6, 21.6], look: [41.6, 1.1, 16.6] },
    { t: 5, pos: [39.0, 1.5, 20.2], look: [42.2, 1.2, 16.2] },
    { t: 9, pos: [38.6, 2.0, 18.6], look: [42.0, 2.4, 9.0] },
  ],
  scene: {
    fromS: 0.3,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: 39.0, z: 18.0, facingDeg: 90 } },
      { character: 'billpayer', start: { x: 38.2, z: 18.3, facingDeg: 90 } },
      { character: 'gymbro', start: { x: 37.4, z: 17.8, facingDeg: 90 } },
      { character: 'freeloader', start: { x: 36.6, z: 18.2, facingDeg: 90 } },
      { character: 'nightowl', start: { x: 35.6, z: 17.9, facingDeg: 90 } },
    ],
    marks: {
      'room:desk#boss': { x: 41.0, z: 17.35, facingDeg: 160 },
      'room:away#boss': { x: 43.4, z: 15.4, facingDeg: 30 },
      'room:away#billpayer': { x: 43.4, z: 15.4, facingDeg: 30 },
      'room:away#gymbro': { x: 43.4, z: 15.4, facingDeg: 30 },
      'room:away#freeloader': { x: 43.4, z: 15.4, facingDeg: 30 },
      'room:away#nightowl': { x: 43.4, z: 15.4, facingDeg: 30 },
    },
    entrances: {},
    beats: [
      { ...go('authority', at.room('desk')), ms: 1600 },
      { ...does('authority', 'clipboard'), ms: 1200 },
      withPrev(say('authority', 'Five passes. Five raccoons. Nobody panic.')),
      { ...go('authority', at.room('away')), ms: 2200 },
      withPrev({ ...go('witness', at.room('away')), ms: 2600 }),
      withPrev({ ...go('culprit', at.room('away')), ms: 3000 }),
      withPrev({ ...go('bystander', at.room('away')), ms: 3400 }),
      withPrev({ ...go('owner', at.room('away'), 'sneak'), ms: 4200 }),
      withPrev(face('owner', 'sleepy')),
    ],
  },
};

/* --------------------------------------------------------- the night out */

/** Lampside, outside Small Hours (`QUARTER_VIEWS.door`). */
const CLUB = { x: 0, z: 0 };

const NIGHT_OUT: Pitch2Shot = {
  id: 'night-out',
  stage: 'quarter',
  page: 'nightlife.html',
  seconds: 20,
  query: 'view=door&panel=off',
  camera: [
    { t: 0, pos: [CLUB.x + 5.5, 2.4, CLUB.z + 7.5], look: [CLUB.x, 1.2, CLUB.z] },
    { t: 7, pos: [CLUB.x + 3.4, 1.5, CLUB.z + 4.6], look: [CLUB.x - 0.2, 1.0, CLUB.z + 0.2] },
    { t: 12.5, pos: [CLUB.x + 0.3, 1.25, CLUB.z + 3.4], look: [CLUB.x, 1.05, CLUB.z] },
    { t: 16, pos: [CLUB.x + 0.9, 1.1, CLUB.z + 1.9], look: [CLUB.x - 0.6, 1.05, CLUB.z + 0.2] },
    { t: 20, pos: [CLUB.x + 2.6, 1.8, CLUB.z + 5.6], look: [CLUB.x, 1.1, CLUB.z] },
  ],
  scene: {
    fromS: 0.4,
    roles: ROLES,
    cast: [
      { character: 'gymbro', start: { x: CLUB.x + 0.4, z: CLUB.z + 0.6, facingDeg: 10 } },
      { character: 'freeloader', start: { x: CLUB.x + 1.4, z: CLUB.z + 0.3, facingDeg: 330 } },
      { character: 'nightowl', start: { x: CLUB.x - 1.2, z: CLUB.z + 0.5, facingDeg: 30 } },
      { character: 'billpayer', start: { x: CLUB.x - 2.1, z: CLUB.z + 1.0, facingDeg: 60 } },
      { character: 'boss', start: { x: CLUB.x + 2.4, z: CLUB.z + 1.1, facingDeg: 300 } },
    ],
    marks: {
      'room:selfie#boss': { x: CLUB.x - 0.2, z: CLUB.z + 1.3, facingDeg: 180 },
      'room:selfie#billpayer': { x: CLUB.x - 0.9, z: CLUB.z + 0.7, facingDeg: 0 },
      'room:selfie#nightowl': { x: CLUB.x + 0.5, z: CLUB.z + 0.6, facingDeg: 0 },
      'room:selfie#freeloader': { x: CLUB.x - 0.3, z: CLUB.z + 0.4, facingDeg: 0 },
    },
    entrances: {},
    beats: [
      face('culprit', 'happy'),
      say('culprit', 'Watch this. I call it the Landlord.', 'sing'),
      look('witness', 'culprit'),
      withPrev(face('witness', 'wide')),
      say('witness', 'Please stop. People can see you.'),
      face('owner', 'happy'),
      say('owner', 'Finally. My hours.'),
      withPrev(face('bystander', 'happy')),
      shout('authority', 'Group photo! Everybody in!'),
      { ...go('authority', at.room('selfie')), ms: 1000 },
      withPrev({ ...go('witness', at.room('selfie')), ms: 1000 }),
      withPrev({ ...go('owner', at.room('selfie')), ms: 1000 }),
      withPrev({ ...go('bystander', at.room('selfie')), ms: 1000 }),
      { ...does('authority', 'film'), ms: 2600 },
      withPrev(say('authority', 'Everybody say rent!')),
      sting('reveal'),
      withPrev(face('witness', 'happy')),
      withPrev(face('owner', 'happy')),
      catchCam('authority'),
      withPrev(face('authority', 'cross')),
      say('authority', 'Again. Without the dance.'),
      say('culprit', 'That was without the dance.'),
    ],
  },
  acting: [
    { who: 'gymbro', fromS: 0.4, toS: 20, clip: 'dance' },
    { who: 'freeloader', fromS: 6.0, toS: 10.5, clip: 'dance' },
    { who: 'nightowl', fromS: 6.4, toS: 10.5, clip: 'dance' },
  ],
  props: [{ kind: 'flash', fromS: 14.2, toS: 14.5, x: CLUB.x - 0.2, y: 1.5, z: CLUB.z + 1.1 }],
};

/* ------------------------------------------------------------- home again */

const RETURN: Pitch2Shot = {
  id: 'return',
  stage: 'street',
  page: 'index.html',
  seconds: 15,
  query: 'debug=1&hour=23.2&season=winter',
  keepOut: { minX: -30, maxX: 4, minZ: PAVE_Z - 3, maxZ: PAVE_Z + 4 },
  camera: [
    { t: 0, pos: [-12.5, 1.5, 22.6], look: [-17.2, 1.0, 18.6] },
    { t: 7, pos: [-15.4, 1.25, 21.6], look: [-18.3, 1.0, 18.2] },
    { t: 11, pos: [-16.6, 1.35, 21.2], look: [-18.3, 1.05, 18.0] },
    { t: 15, pos: [-14.0, 6.5, 27.0], look: [-18.3, 4.2, 16.0] },
  ],
  scene: {
    fromS: 0.3,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: -10.6, z: PAVE_Z - 0.2, facingDeg: 270 } },
      { character: 'billpayer', start: { x: -10.0, z: PAVE_Z + 0.5, facingDeg: 270 } },
      { character: 'gymbro', start: { x: -9.4, z: PAVE_Z - 0.1, facingDeg: 270 } },
      { character: 'nightowl', start: { x: -8.8, z: PAVE_Z + 0.4, facingDeg: 270 } },
      { character: 'freeloader', start: { x: -8.0, z: PAVE_Z, facingDeg: 270 } },
    ],
    marks: {
      'room:home#boss': { x: DOOR_X + 0.4, z: PAVE_Z - 0.8, facingDeg: 160 },
      'room:home#billpayer': { x: DOOR_X - 0.5, z: PAVE_Z - 0.2, facingDeg: 120 },
      'room:home#gymbro': { x: DOOR_X + 1.2, z: PAVE_Z - 0.1, facingDeg: 230 },
      'room:home#nightowl': { x: DOOR_X - 1.1, z: PAVE_Z + 0.4, facingDeg: 100 },
      'room:home#freeloader': { x: DOOR_X + 0.6, z: PAVE_Z + 0.6, facingDeg: 200 },
    },
    entrances: {},
    beats: [
      { ...go('authority', at.room('home')), ms: 6200 },
      withPrev({ ...go('witness', at.room('home')), ms: 6400 }),
      withPrev({ ...go('culprit', at.room('home')), ms: 6000 }),
      withPrev({ ...go('owner', at.room('home')), ms: 6600 }),
      withPrev({ ...go('bystander', at.room('home')), ms: 6800 }),
      withPrev(face('witness', 'sleepy')),
      withPrev(face('authority', 'sleepy')),
      say('witness', 'Nine hours at the airport. Two at the club.'),
      say('witness', 'Zero holidays.'),
      pause(500),
      face('bystander', 'happy'),
      say('bystander', 'Same time next year?'),
      look('authority', 'bystander'),
      withPrev(look('culprit', 'bystander')),
      withPrev(look('witness', 'bystander')),
      withPrev(look('owner', 'bystander')),
      pause(700),
      { ...does('authority', 'slow-clap'), ms: 1600 },
    ],
  },
  acting: [
    { who: 'boss', fromS: 12.4, toS: 15, clip: 'hug' },
    { who: 'billpayer', fromS: 12.4, toS: 15, clip: 'hug' },
    { who: 'gymbro', fromS: 12.4, toS: 15, clip: 'hug' },
    { who: 'nightowl', fromS: 12.4, toS: 15, clip: 'hug' },
    { who: 'freeloader', fromS: 12.4, toS: 15, clip: 'hug' },
  ],
};

/* ---------------------------------------------------- cards and gameplay */

const MOTTO = [
  'Slow is smooth. Smooth is fast.',
  'But living with these raccoons is never smooth.',
] as const;

const OPEN_CARD: Pitch2Shot = {
  id: 'card-open',
  stage: 'card',
  page: 'film2-card.html',
  seconds: 6,
  query: 'card=open',
  card: MOTTO,
};

const CLOSE_CARD: Pitch2Shot = {
  id: 'card-close',
  stage: 'card',
  page: 'film2-card.html',
  seconds: 6,
  query: 'card=close',
  card: ['ROOMATE', 'Life in the Trenches', MOTTO[1]],
};

/** The player at the airport: down the queue channel to the arch, with the HUD. */
const PLAY_AIRPORT: Pitch2Shot = {
  id: 'play-airport',
  stage: 'play',
  page: 'index.html',
  seconds: 9,
  query: 'at=airport-security&debug=1&hour=17.8',
  touches: [
    { fromS: 0.6, toS: 4.4, stick: [0.15, -0.95] },
    { fromS: 4.4, toS: 7.4, stick: [0.9, -0.3] },
    { fromS: 7.9, toS: 8.2, tap: 'action-primary' },
  ],
};

/** The player home again, on the snowy pavement, with the HUD. */
const PLAY_STREET: Pitch2Shot = {
  id: 'play-street',
  stage: 'play',
  page: 'index.html',
  seconds: 8,
  query: 'debug=1&hour=23&season=winter',
  touches: [
    { fromS: 0.6, toS: 5.0, stick: [-0.95, -0.1] },
    { fromS: 5.0, toS: 7.4, stick: [-0.6, -0.75] },
  ],
};

/** The film in order. */
export const PITCH2_SHOTS: readonly Pitch2Shot[] = [
  OPEN_CARD,
  STREET_DUSK,
  TAXI,
  DRIVE,
  HALL,
  CHECKIN,
  PLAY_AIRPORT,
  SECURITY,
  GATE,
  BOARDING,
  NIGHT_OUT,
  PLAY_STREET,
  RETURN,
  CLOSE_CARD,
];

export const PITCH2_FPS = 30;

export function pitch2Shot(id: string): Pitch2Shot | undefined {
  return PITCH2_SHOTS.find((shot) => shot.id === id);
}

/** Where each shot starts in the whole film, seconds. */
export function pitch2Starts(): readonly { readonly id: string; readonly fromS: number }[] {
  let t = 0;
  return PITCH2_SHOTS.map((shot) => {
    const from = t;
    t += shot.seconds;
    return { id: shot.id, fromS: from };
  });
}
