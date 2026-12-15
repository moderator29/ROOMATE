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
  pause,
  say,
  shout,
  sting,
  withPrev,
} from '../comedy/beats.js';
import type { SceneScriptDef } from '../comedy/script.js';
import type { BitBeat, BitRole } from '../comedy/types.js';

/** Which world a shot is played in. */
export type Pitch2Stage = 'card' | 'street' | 'airport' | 'quarter' | 'club' | 'play';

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

/* ------------------------------------------------------------ the street */

/** The south pavement of the Row outside Number 14 (`STREET_SCENE`), and its kerb. */
const PAVE_Z = 18.75;
const DOOR_X = -18.3;
const DOOR_Z = 16.65;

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
    {
      kind: 'bag',
      fromS: 0,
      toS: 12,
      x: -21.0,
      y: 0,
      z: PAVE_Z + 0.75,
      yaw: 0.3,
      colour: '#2f4a5c',
    },
    {
      kind: 'bag',
      fromS: 0,
      toS: 12,
      x: -20.1,
      y: 0,
      z: PAVE_Z + 0.8,
      yaw: -0.2,
      colour: '#b99460',
    },
    {
      kind: 'bag',
      fromS: 0,
      toS: 12,
      x: -15.0,
      y: 0,
      z: PAVE_Z + 0.55,
      yaw: 0.1,
      colour: '#3e5e4a',
    },
  ],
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
