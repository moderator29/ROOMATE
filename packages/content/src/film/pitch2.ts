/**
 * Pitch film 2, "The City Never Sleeps" (`docs/pitch/THREE-FILMS.md`,
 * `docs/pitch/VO-film2.md`): the shot list.
 *
 * The city as a living world from blue dusk to the small hours: an aerial
 * into the snowy hero corner, the crew out of Number 14 with a plan, Market
 * Row's stalls, Fairlight Square under its lights, Riverside Central and the
 * train across town (the door gag, the seat-hog), the queue at the Deep End
 * and the night inside it, and the walk home in the snow. Calm, beautiful
 * moments, broken by raccoons. "Slow is smooth. Smooth is fast. But living
 * with these raccoons is never smooth."
 *
 * Each shot is played on its own page (`tools/film/render-pitch2.ts`): the
 * page is opened with the shot's query, the film waits until the world has
 * loaded, then its clock is stepped a frame at a time. Every number a shot
 * needs is here: the camera's keys, the scene's beats and marks, the film's
 * own props and what the actors do beyond the beats (a lift onto a seat, a
 * clip a beat has no word for, getting into a car).
 *
 * Station shots are played in the station's own frame (`rail/film.ts`,
 * `rail.html`) and the club's in the hall's (`nightlife/deepEndHall.ts`,
 * `nightlife.html?inside=deep-end`); the street's in the city's.
 *
 * Comedy library (`docs/founder/COMEDY-LIBRARY.md`): #124 the embarrassing
 * dance and #112 the holiday photographer, the free sample, the door that
 * will not wait and the bag that needs its own seat.
 */

import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { FilmKey } from '../city/film.js';
import { MARKET_ROW_MARKET } from '../city/market.js';
import { DEEP_END_FILM, DEEP_END_HALL } from '../nightlife/deepEndHall.js';
import {
  boardingLineUp,
  HERO_TRAIN_DOORS,
  HERO_TRAIN_SEATS,
  RAIL_FILM_SHOTS,
  RAIL_FILM_SPOTS,
  type RailShot,
} from '../rail/film.js';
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
import { pitch2LineOf } from './pitch2Lines.js';
import { PITCH2_TAKES } from './pitch2Takes.js';

export * from './pitch2Lines.js';
export * from './pitch2Takes.js';

/** Which world a shot is played in. */
export type Pitch2Stage =
  'card' | 'street' | 'station' | 'airport' | 'quarter' | 'club' | 'play' | 'lift' | 'mall';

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
/**
 * One press in Number 14's lift, at a moment of the shot. Each is the
 * game's own call on the car (`cabinCar.ts`): the car's machine does the
 * rest, so the doors, the lit buttons and the indicator are the game's.
 */
export interface Pitch2LiftPress {
  readonly atS: number;
  /** The landing button, a floor button, the close button, or a tail in the doors. */
  readonly press: 'call' | 'floor' | 'close' | 'tail';
  /** The floor, as a stop index from the ground up, for a floor button. */
  readonly stop?: number;
}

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
  /** Number 14's lift, pressed on cue: the landing button, a floor, the close button, a tail. */
  readonly lift?: readonly Pitch2LiftPress[];
  /**
   * The punchlines the lens cuts in to the speaker's face for, by their
   * words: from just before the line until just after it, then back to the
   * shot's own keys.
   */
  readonly closeUps?: readonly string[];
  /** Reaction cut-ins: a face for a beat after a gag, in the shot's seconds. */
  readonly cutIns?: readonly {
    readonly who: CharacterId;
    readonly fromS: number;
    readonly toS: number;
  }[];
}

/** A breath after each voiced line before the next beat, seconds. */
const LINE_GAP_S = 0.3;

/**
 * Times every say beat whose words were recorded to its take
 * (`PITCH2_TAKES`), so the bubble, the mouth and the voice end together.
 */
function voiced(beats: readonly BitBeat[]): readonly BitBeat[] {
  return beats.map((beat) => {
    if (beat.beat !== 'say') return beat;
    const line = beat.lines[0] === undefined ? undefined : pitch2LineOf(beat.lines[0]);
    const take = line === undefined ? undefined : PITCH2_TAKES[line.id];
    return take === undefined ? beat : { ...beat, ms: Math.round((take + LINE_GAP_S) * 1000) };
  });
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
/** The hero corner's stage: no passer-by walks through the crew. */
const HOME_STAGE = { minX: -30, maxX: 4, minZ: PAVE_Z - 3, maxZ: PAVE_Z + 4 } as const;

const DEG = 180 / Math.PI;

/** From the sky over the snowy city at blue dusk, down into the hero corner. */
const CITY_AERIAL: Pitch2Shot = {
  id: 'city-aerial',
  stage: 'street',
  page: 'index.html',
  seconds: 7,
  query: 'at=home-kerb&debug=1&hour=17.4&season=winter',
  camera: [
    /* Down the Row from the east, over the middle of the road: nothing to clip. */
    { t: 0, pos: [70, 78, 30], look: [-18, 0, 18] },
    { t: 3.5, pos: [26, 32, 25.5], look: [-18, 3, 17.5] },
    { t: 7, pos: [-5, 8, 25.2], look: [-18.5, 3, 17] },
  ],
};

/** Out of Number 14 with a plan, from across the road. */
const HERO_CORNER: Pitch2Shot = {
  id: 'hero-corner',
  stage: 'street',
  page: 'index.html',
  seconds: 15.2,
  closeUps: ['Home by one is a lie.', 'It is always me.'],
  query: 'at=home-kerb&debug=1&hour=17.5&season=winter&weather=sleet',
  keepOut: HOME_STAGE,
  camera: [
    { t: 0, pos: [-8, 1.3, 27.5], look: [-18, 1.4, 18] },
    { t: 6, pos: [-12.5, 1.4, 24.5], look: [-18.4, 1.2, 18.2] },
    { t: 10, pos: [-15.6, 1.35, 22.2], look: [-18.6, 1.1, 18.3] },
    { t: 15.2, pos: [-16.2, 1.9, 23.6], look: [-19, 1.2, 18.2] },
  ],
  scene: {
    fromS: 0.8,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: DOOR_X + 0.6, z: PAVE_Z - 0.6, facingDeg: 150 } },
      { character: 'billpayer', start: { x: DOOR_X - 1.6, z: PAVE_Z + 0.1, facingDeg: 80 } },
      { character: 'nightowl', start: { x: DOOR_X - 2.5, z: PAVE_Z - 0.2, facingDeg: 70 } },
      { character: 'gymbro', start: { x: DOOR_X, z: DOOR_Z + 0.2, facingDeg: 0 } },
      { character: 'freeloader', start: { x: DOOR_X + 1.9, z: PAVE_Z + 0.2, facingDeg: 250 } },
    ],
    marks: {
      'room:door#gymbro': { x: DOOR_X, z: DOOR_Z + 0.2, facingDeg: 0 },
    },
    entrances: {
      gymbro: { x: DOOR_X + 0.1, z: PAVE_Z - 0.3, facingDeg: 20 },
    },
    beats: voiced([
      { ...does('authority', 'phone-call'), ms: 2400 },
      withPrev(say('authority', 'Plan. Market, train, club. Home by one.')),
      { beat: 'enter', who: 'culprit', from: at.room('door'), ms: 1600 },
      withPrev(face('culprit', 'smug')),
      say('culprit', 'Home by one is a lie.'),
      face('bystander', 'happy'),
      say('bystander', 'Who is paying?'),
      look('authority', 'witness'),
      withPrev(look('culprit', 'witness')),
      withPrev(look('owner', 'witness')),
      withPrev(look('bystander', 'witness')),
      pause(600),
      face('witness', 'cross'),
      say('witness', 'It is always me.'),
    ]),
  },
};

/* ------------------------------------------------------------- the market */

/** The coffee cart on Market Row: its stand in the city, from the hall's front. */
const MARKET_HALL = { x: 43.9, z: 11.55 } as const;
const CART = MARKET_ROW_MARKET.stalls[1].stand;
const CART_X = MARKET_HALL.x + CART.x;
const CART_Z = MARKET_HALL.z + CART.z;
/** Where a customer stands at a stall: a pace out from its counter. */
const SHOP_Z = CART_Z + 1.3;

const MARKET: Pitch2Shot = {
  id: 'market-row',
  stage: 'street',
  page: 'index.html',
  seconds: 17,
  closeUps: ['That is a whole coffee.', 'Put it on my tab. Like everything.'],
  cutIns: [{ who: 'freeloader', fromS: 7.1, toS: 7.9 }],
  query: 'at=home-kerb&debug=1&hour=17.8&season=winter&weather=sleet',
  keepOut: { minX: CART_X - 10, maxX: CART_X + 12, minZ: CART_Z - 1, maxZ: CART_Z + 4 },
  camera: [
    { t: 0, pos: [CART_X + 9, 2.6, SHOP_Z + 5.5], look: [CART_X, 1.2, CART_Z] },
    { t: 6, pos: [CART_X + 4.2, 1.6, SHOP_Z + 3.4], look: [CART_X - 0.3, 1.1, CART_Z] },
    { t: 11, pos: [CART_X + 1.6, 1.4, SHOP_Z + 2.4], look: [CART_X - 0.8, 1.1, SHOP_Z] },
    { t: 17, pos: [CART_X - 3.5, 2.2, SHOP_Z + 4.5], look: [CART_X + 3, 1.0, SHOP_Z] },
  ],
  scene: {
    fromS: 0.6,
    roles: ROLES,
    cast: [
      { character: 'freeloader', start: { x: CART_X, z: SHOP_Z, facingDeg: 180 } },
      { character: 'nightowl', start: { x: CART_X - 1.0, z: SHOP_Z + 0.3, facingDeg: 150 } },
      { character: 'billpayer', start: { x: CART_X + 1.1, z: SHOP_Z + 0.4, facingDeg: 210 } },
      { character: 'gymbro', start: { x: CART_X + 2.3, z: SHOP_Z + 0.2, facingDeg: 240 } },
      { character: 'boss', start: { x: CART_X - 2.1, z: SHOP_Z + 0.5, facingDeg: 110 } },
    ],
    marks: {
      'room:on#boss': { x: CART_X - 6, z: SHOP_Z + 0.6, facingDeg: 270 },
      'room:on#gymbro': { x: CART_X - 5.2, z: SHOP_Z + 0.1, facingDeg: 270 },
    },
    entrances: {},
    beats: voiced([
      face('bystander', 'happy'),
      say('bystander', 'Is this a free sample?'),
      { ...does('bystander', 'chew'), ms: 1800 },
      withPrev(face('bystander', 'chewing')),
      look('owner', 'bystander'),
      withPrev(face('owner', 'wide')),
      say('owner', 'That is a whole coffee.'),
      look('witness', 'bystander'),
      { ...does('witness', 'facepalm'), ms: 1200 },
      say('witness', 'Put it on my tab. Like everything.'),
      { ...does('authority', 'tap-foot'), ms: 1200 },
      shout('authority', 'Keep moving. The train is at eight.'),
      { ...go('authority', at.room('on')), ms: 2600 },
      withPrev({ ...go('culprit', at.room('on')), ms: 2600 }),
    ]),
  },
  acting: [{ who: 'billpayer', fromS: 10.2, toS: 12.2, clip: 'hand-over' }],
};

/* ------------------------------------------------------------- the square */

/** Fairlight Square's north edge, across the road from the Deep End. */
const SQ = { x: -82, z: -9 } as const;

const SQUARE: Pitch2Shot = {
  id: 'square',
  stage: 'street',
  page: 'index.html',
  seconds: 12.5,
  closeUps: ['Train in four minutes. Run!'],
  query: 'at=square&debug=1&hour=18.4&season=winter&weather=sleet',
  keepOut: { minX: SQ.x - 8, maxX: SQ.x + 8, minZ: SQ.z - 4, maxZ: SQ.z + 5 },
  camera: [
    { t: 0, pos: [SQ.x - 14, 7, SQ.z + 16], look: [SQ.x, 1.5, SQ.z] },
    { t: 6, pos: [SQ.x - 5, 2.2, SQ.z + 6.5], look: [SQ.x, 1.2, SQ.z] },
    { t: 12.5, pos: [SQ.x - 2, 1.6, SQ.z + 4.2], look: [SQ.x + 2, 1.1, SQ.z - 1] },
  ],
  scene: {
    fromS: 0.6,
    roles: ROLES,
    cast: [
      { character: 'nightowl', start: { x: SQ.x, z: SQ.z, facingDeg: 160 } },
      { character: 'boss', start: { x: SQ.x + 1.3, z: SQ.z + 0.5, facingDeg: 200 } },
      { character: 'billpayer', start: { x: SQ.x - 1.2, z: SQ.z + 0.6, facingDeg: 140 } },
      { character: 'gymbro', start: { x: SQ.x + 2.4, z: SQ.z - 0.4, facingDeg: 230 } },
      { character: 'freeloader', start: { x: SQ.x - 2.2, z: SQ.z - 0.2, facingDeg: 110 } },
    ],
    marks: {
      'room:run#boss': { x: SQ.x + 9, z: SQ.z + 1, facingDeg: 90 },
      'room:run#billpayer': { x: SQ.x + 8.5, z: SQ.z + 2, facingDeg: 90 },
      'room:run#gymbro': { x: SQ.x + 10, z: SQ.z + 0.5, facingDeg: 90 },
      'room:run#nightowl': { x: SQ.x + 8, z: SQ.z + 1.4, facingDeg: 90 },
      'room:run#freeloader': { x: SQ.x + 7.6, z: SQ.z + 0.2, facingDeg: 90 },
    },
    entrances: {},
    beats: voiced([
      face('owner', 'happy'),
      say('owner', 'Night time. Finally. My hours.'),
      { ...does('owner', 'stretch'), ms: 1400 },
      { ...does('authority', 'phone-call'), ms: 1400 },
      face('authority', 'shock'),
      shout('authority', 'Train in four minutes. Run!'),
      { ...go('authority', at.room('run'), 'run'), ms: 2400 },
      withPrev({ ...go('witness', at.room('run'), 'run'), ms: 2500 }),
      withPrev({ ...go('culprit', at.room('run'), 'run'), ms: 2200 }),
      withPrev({ ...go('owner', at.room('run'), 'run'), ms: 2700 }),
      withPrev({ ...go('bystander', at.room('run'), 'run'), ms: 2900 }),
    ]),
  },
};

/* ----------------------------------------------------- station and train */

/** A framed rail move (`RAIL_FILM_SHOTS`) as the film's camera keys, from `t0`. */
function railKeys(move: RailShot, t0 = 0, seconds = move.seconds): readonly FilmKey[] {
  return [
    { t: t0, pos: move.from.eye, look: move.from.at },
    { t: t0 + seconds, pos: move.to.eye, look: move.to.at },
  ];
}

/** Riverside Central in the evening, a Moss Line train calling at platform 3. */
const STATION_QUERY = 'view=platform&panel=off&hour=19&minute=12';
/**
 * The door gag's minute. The station's clock runs with the shot's (1.5 s a
 * sim minute), and the 19:xx Moss Line runs in from :01, opens its doors at
 * :05 and boards until :12.7: from 19:02.2 it is rolling in through the
 * arrival and its doors open as the scene starts at 4.2 s.
 */
const DOOR_QUERY = 'view=platform&panel=off&hour=19&minute=2.2';

/** Car 1, door 1: where the door gag plays; and car 1's first bench, for the seat-hog. */
const HERO_DOOR = HERO_TRAIN_DOORS.find((d) => d.car === 1 && d.door === 1);
const DOOR_WAIT = HERO_DOOR?.wait ?? [0, 0, 0];
const DOOR_IN = HERO_DOOR?.inside ?? [0, 0, 0];
/**
 * Where each boarder ends up inside, in the order they pass the door. Each
 * waits on his own straight line through the doorway's middle, one
 * `BOARD_GAP_M` behind the one before, steps up to his line-up spot as the
 * doors open, then all run in at one pace, so they cross the gap in turn,
 * square through the open doorway, clear of the leaves, the frame and each
 * other.
 */
const BOARDERS = [
  { who: 'boss', to: { x: DOOR_IN[0] - 1.1, z: DOOR_IN[2] + 0.4, facingDeg: 180 } },
  { who: 'billpayer', to: { x: DOOR_IN[0] - 0.5, z: DOOR_IN[2], facingDeg: 180 } },
  { who: 'nightowl', to: { x: DOOR_IN[0] + 1.1, z: DOOR_IN[2] + 0.4, facingDeg: 180 } },
  { who: 'freeloader', to: { x: DOOR_IN[0] + 0.5, z: DOOR_IN[2], facingDeg: 180 } },
] as const;
const BOARD_FIRST_M = 0.8;
const BOARD_GAP_M = 0.7;
/** How far back from his line-up spot each one waits while the doors open. */
const BOARD_STEP_UP_M = 0.4;
const BOARD_MPS = 3;
const BOARD_LINE_UP_MS = 600;
/** Boarder `i`'s spot on his line, `extra` metres further back than his line-up spot. */
const boardLineUp = (i: number, extra = 0): { x: number; z: number; facingDeg: number } => {
  const to = BOARDERS[i]?.to ?? { x: 0, z: 0 };
  return HERO_DOOR === undefined
    ? { ...to, facingDeg: 0 }
    : boardingLineUp(HERO_DOOR, to, BOARD_FIRST_M + i * BOARD_GAP_M + extra);
};
/** Milliseconds for boarder `i` to run from his line-up spot to his place, at one pace. */
const boardMs = (i: number): number => {
  const from = boardLineUp(i);
  const to = BOARDERS[i]?.to ?? from;
  return Math.round((Math.hypot(to.x - from.x, to.z - from.z) / BOARD_MPS) * 1000);
};
const BOARD_ROLE: Readonly<Record<(typeof BOARDERS)[number]['who'], BitRole>> = {
  boss: 'authority',
  billpayer: 'witness',
  nightowl: 'owner',
  freeloader: 'bystander',
};
const BENCH = HERO_TRAIN_SEATS.filter((s) => s.car === 1 && s.bench === 1 && s.side === 'far');
const seatAt = (i: number): { x: number; z: number; facingDeg: number } => {
  const seat = BENCH[Math.min(i, BENCH.length - 1)];
  return {
    x: seat?.at[0] ?? 0,
    z: seat?.at[2] ?? 0,
    facingDeg: (seat?.facing ?? 0) * DEG,
  };
};
const spot = (s: {
  readonly at: readonly [number, number, number];
  readonly facing: number;
}): { x: number; z: number; facingDeg: number } => ({
  x: s.at[0],
  z: s.at[2],
  facingDeg: s.facing * DEG,
});
const QUEUE = RAIL_FILM_SPOTS.machineQueue;

const STATION_AERIAL: Pitch2Shot = {
  id: 'station-aerial',
  stage: 'station',
  page: 'rail.html',
  seconds: RAIL_FILM_SHOTS.aerial.seconds,
  query: STATION_QUERY,
  camera: railKeys(RAIL_FILM_SHOTS.aerial),
};

/** The ticket machine: one raccoon pays for five, one walks through the wide gate. */
const STATION_HALL: Pitch2Shot = {
  id: 'station-hall',
  stage: 'station',
  page: 'rail.html',
  seconds: 10.8,
  closeUps: ['Make it four. I know a way.', 'That is the staff gate.'],
  query: STATION_QUERY,
  camera: [...railKeys(RAIL_FILM_SHOTS.hall, 0, 5), ...railKeys(RAIL_FILM_SHOTS.gates, 5.5, 5.3)],
  scene: {
    fromS: 0.4,
    roles: ROLES,
    cast: [
      { character: 'billpayer', start: spot(QUEUE[0]) },
      { character: 'boss', start: spot(QUEUE[1]) },
      { character: 'freeloader', start: spot(QUEUE[2]) },
      { character: 'gymbro', start: spot(RAIL_FILM_SPOTS.hallEntrance) },
      {
        character: 'nightowl',
        start: { ...spot(RAIL_FILM_SPOTS.hallEntrance), x: RAIL_FILM_SPOTS.hallEntrance.at[0] + 1 },
      },
    ],
    marks: {
      'room:gate#freeloader': spot(RAIL_FILM_SPOTS.gateOut),
    },
    entrances: {},
    beats: voiced([
      say('witness', 'Five singles, please.'),
      withPrev(face('witness', 'cross')),
      say('bystander', 'Make it four. I know a way.'),
      withPrev(face('bystander', 'smug')),
      { ...go('bystander', at.room('gate'), 'sneak'), ms: 3200 },
      look('authority', 'bystander'),
      withPrev(face('authority', 'wide')),
      say('authority', 'That is the staff gate.'),
    ]),
  },
};

/** The doors chime, everybody is in but one, and his bag is in without him. */
const TRAIN_DOOR: Pitch2Shot = {
  id: 'train-door',
  stage: 'station',
  page: 'rail.html',
  seconds: 14.8,
  /* Her line plays on the wide: a close-up on her, inside the car, would sit in the door leaf. */
  closeUps: ['I am in. Mostly.'],
  cutIns: [{ who: 'gymbro', fromS: 13.99, toS: 14.8 }],
  query: DOOR_QUERY,
  camera: [...railKeys(RAIL_FILM_SHOTS.arrival, 0, 4), ...railKeys(RAIL_FILM_SHOTS.door, 4, 10.8)],
  scene: {
    fromS: 4.2,
    roles: ROLES,
    cast: [
      /* Beside the door, clear of the line the others board on. */
      { character: 'gymbro', start: { x: DOOR_WAIT[0] + 0.5, z: DOOR_WAIT[2], facingDeg: 0 } },
      ...BOARDERS.map(({ who }, i) => ({
        character: who,
        start: boardLineUp(i, BOARD_STEP_UP_M),
      })),
    ],
    marks: Object.fromEntries(
      BOARDERS.flatMap(({ who, to }, i) => [
        [`room:line#${who}`, boardLineUp(i)],
        [`room:in#${who}`, to],
      ]),
    ),
    entrances: {},
    beats: voiced([
      shout('authority', 'Doors are closing. In!'),
      ...BOARDERS.map(({ who }, i) => {
        const lineUp = { ...go(BOARD_ROLE[who], at.room('line')), ms: BOARD_LINE_UP_MS };
        return i === 0 ? lineUp : withPrev(lineUp);
      }),
      ...BOARDERS.map(({ who }, i) => {
        const run = { ...go(BOARD_ROLE[who], at.room('in'), 'run'), ms: boardMs(i) };
        return i === 0 ? run : withPrev(run);
      }),
      withPrev(face('culprit', 'smug')),
      say('culprit', 'I am in. Mostly.'),
      look('witness', 'culprit'),
      withPrev(face('witness', 'wide')),
      say('witness', 'Your bag is in. You are not.'),
      sting('trombone'),
    ]),
  },
  acting: [{ who: 'gymbro', fromS: 6.5, toS: 14.8, clip: 'push' }],
  props: [
    {
      kind: 'bag',
      fromS: 0,
      toS: 14.8,
      x: DOOR_IN[0],
      y: 0,
      z: DOOR_IN[2] + 0.3,
      yaw: 0.2,
      colour: '#2f4a5c',
    },
  ],
};

/** Across town: the bag that needs its own seat, and a nap against the window. */
const TRAIN_SEAT: Pitch2Shot = {
  id: 'train-seat',
  stage: 'station',
  page: 'rail.html',
  seconds: 11,
  closeUps: ['It is taken. Leg day. The bag needs a rest.', 'Wake me at the club.'],
  query: 'view=interior&panel=off&hour=19&minute=12',
  camera: [
    ...railKeys(RAIL_FILM_SHOTS.interior, 0, 6),
    ...railKeys(RAIL_FILM_SHOTS.window, 6.3, 4.7),
  ],
  scene: {
    fromS: 0.5,
    roles: ROLES,
    cast: [
      { character: 'gymbro', start: seatAt(0) },
      { character: 'nightowl', start: seatAt(3) },
      { character: 'billpayer', start: { x: seatAt(1).x, z: seatAt(1).z - 0.9, facingDeg: 0 } },
      { character: 'boss', start: { x: seatAt(2).x + 0.4, z: seatAt(2).z - 1.0, facingDeg: 300 } },
      {
        character: 'freeloader',
        start: { x: seatAt(1).x - 1.4, z: seatAt(1).z - 1.1, facingDeg: 60 },
      },
    ],
    marks: {},
    entrances: {},
    beats: voiced([
      say('witness', 'Is this seat free?'),
      look('culprit', 'witness'),
      withPrev(face('culprit', 'smug')),
      say('culprit', 'It is taken. Leg day. The bag needs a rest.'),
      face('witness', 'cross'),
      { ...does('witness', 'facepalm'), ms: 1200 },
      face('owner', 'sleepy'),
      say('owner', 'Wake me at the club.', 'whisper'),
    ]),
  },
  acting: [
    { who: 'gymbro', fromS: 0, toS: 11, clip: 'seated' },
    { who: 'nightowl', fromS: 0, toS: 11, clip: 'seated' },
  ],
  props: [
    {
      kind: 'bag',
      fromS: 0,
      toS: 11,
      x: seatAt(1).x,
      y: 0.46,
      z: seatAt(1).z,
      yaw: 0.1,
      colour: '#2f4a5c',
    },
  ],
};

/* --------------------------------------------------------- the night out */

/** The Deep End's door on its lot across the north street from the square. */
const CLUB_DOOR = { x: -88.6, z: -35.35 } as const;
const CLUB_PAVE_Z = CLUB_DOOR.z + 2.4;

const CLUB_STREET: Pitch2Shot = {
  id: 'club-street',
  stage: 'street',
  page: 'index.html',
  seconds: 16.4,
  closeUps: ['There is no list.', 'Plus one of who?', 'Yes.'],
  query: 'at=deep-end-front&debug=1&hour=21.5&season=winter&weather=sleet',
  keepOut: {
    minX: CLUB_DOOR.x - 6,
    maxX: CLUB_DOOR.x + 10,
    minZ: CLUB_DOOR.z,
    maxZ: CLUB_PAVE_Z + 3,
  },
  camera: [
    { t: 0, pos: [CLUB_DOOR.x + 9, 4.5, CLUB_DOOR.z + 12], look: [CLUB_DOOR.x, 2.4, CLUB_DOOR.z] },
    { t: 6, pos: [CLUB_DOOR.x + 5, 1.7, CLUB_PAVE_Z + 4], look: [CLUB_DOOR.x, 1.5, CLUB_DOOR.z] },
    {
      t: 16.4,
      pos: [CLUB_DOOR.x + 2.2, 1.4, CLUB_PAVE_Z + 2.4],
      look: [CLUB_DOOR.x - 0.4, 1.2, CLUB_PAVE_Z],
    },
  ],
  scene: {
    fromS: 0.5,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: CLUB_DOOR.x + 6, z: CLUB_PAVE_Z, facingDeg: 270 } },
      {
        character: 'billpayer',
        start: { x: CLUB_DOOR.x + 7, z: CLUB_PAVE_Z + 0.5, facingDeg: 270 },
      },
      {
        character: 'gymbro',
        start: { x: CLUB_DOOR.x + 7.6, z: CLUB_PAVE_Z - 0.3, facingDeg: 270 },
      },
      {
        character: 'nightowl',
        start: { x: CLUB_DOOR.x + 8.4, z: CLUB_PAVE_Z + 0.3, facingDeg: 270 },
      },
      { character: 'freeloader', start: { x: CLUB_DOOR.x + 9.2, z: CLUB_PAVE_Z, facingDeg: 270 } },
    ],
    marks: {
      'room:rope#boss': { x: CLUB_DOOR.x + 0.8, z: CLUB_PAVE_Z - 0.2, facingDeg: 270 },
      'room:rope#billpayer': { x: CLUB_DOOR.x + 1.8, z: CLUB_PAVE_Z + 0.4, facingDeg: 270 },
      'room:rope#freeloader': { x: CLUB_DOOR.x + 2.6, z: CLUB_PAVE_Z - 0.1, facingDeg: 270 },
    },
    entrances: {},
    beats: voiced([
      { ...go('authority', at.room('rope')), ms: 3200 },
      withPrev({ ...go('witness', at.room('rope')), ms: 3400 }),
      withPrev({ ...go('bystander', at.room('rope')), ms: 3600 }),
      face('authority', 'smug'),
      say('authority', 'We are on the list.'),
      say('witness', 'There is no list.'),
      say('authority', 'There is always a list.'),
      face('bystander', 'happy'),
      say('bystander', 'I am the plus-one.'),
      look('witness', 'bystander'),
      say('witness', 'Plus one of who?'),
      say('bystander', 'Yes.'),
    ]),
  },
};

/** Inside the Deep End: the dance-off at the pool's edge, the bar, the group photo. */
const DECK = DEEP_END_FILM.deckSpot;
const BAR_Z = DEEP_END_HALL.bar.z + 1;

const CLUB_INSIDE: Pitch2Shot = {
  id: 'club-inside',
  stage: 'club',
  page: 'nightlife.html',
  seconds: 23.2,
  closeUps: [
    'You cannot beat a raccoon at night.',
    /* The order at the bar plays on the wide: a close-up lens there sat inside the counter. */
    'Again. Without the dance.',
    'That was without the dance.',
  ],
  query: 'inside=deep-end&panel=off',
  camera: [
    { t: 0, pos: DEEP_END_FILM.wide.pos, look: DEEP_END_FILM.wide.look },
    { t: 4, pos: [DECK.x - 2.6, 1.6, DECK.z + 4.2], look: [DECK.x + 0.5, 1.0, DECK.z] },
    { t: 9, pos: DEEP_END_FILM.bar.pos, look: DEEP_END_FILM.bar.look },
    { t: 13, pos: [DECK.x - 0.4, 1.4, DECK.z + 3.4], look: [DECK.x + 0.2, 1.05, DECK.z + 0.6] },
    { t: 23.2, pos: [DECK.x - 3.4, 2.4, DECK.z + 6.2], look: [DECK.x + 1, 1.1, DECK.z] },
  ],
  scene: {
    fromS: 0.4,
    roles: ROLES,
    cast: [
      { character: 'gymbro', start: { x: DECK.x + 1.4, z: DECK.z + 0.4, facingDeg: 300 } },
      { character: 'nightowl', start: { x: DECK.x - 0.2, z: DECK.z + 0.6, facingDeg: 70 } },
      { character: 'freeloader', start: { x: DECK.x + 0.6, z: DECK.z + 1.6, facingDeg: 200 } },
      { character: 'billpayer', start: { x: -4.2, z: BAR_Z, facingDeg: 180 } },
      { character: 'boss', start: { x: DECK.x - 1.4, z: DECK.z + 1.8, facingDeg: 120 } },
    ],
    marks: {
      'room:selfie#boss': { x: DECK.x + 0.2, z: DECK.z + 2.6, facingDeg: 180 },
      'room:selfie#billpayer': { x: DECK.x - 0.5, z: DECK.z + 1.8, facingDeg: 0 },
      'room:selfie#nightowl': { x: DECK.x + 0.9, z: DECK.z + 1.7, facingDeg: 0 },
      'room:selfie#freeloader': { x: DECK.x + 0.2, z: DECK.z + 1.4, facingDeg: 0 },
      'room:selfie#gymbro': { x: DECK.x + 1.6, z: DECK.z + 1.9, facingDeg: 330 },
    },
    entrances: {},
    beats: voiced([
      face('culprit', 'happy'),
      say('culprit', 'Dance-off. Winner never pays rent.', 'sing'),
      face('owner', 'smug'),
      say('owner', 'You cannot beat a raccoon at night.'),
      pause(1800),
      say('witness', 'Five waters. And a receipt.'),
      withPrev(face('witness', 'cross')),
      shout('authority', 'Group photo! Everybody in!'),
      { ...go('authority', at.room('selfie')), ms: 1200 },
      withPrev({ ...go('witness', at.room('selfie')), ms: 1600 }),
      withPrev({ ...go('owner', at.room('selfie')), ms: 1200 }),
      withPrev({ ...go('bystander', at.room('selfie')), ms: 1200 }),
      withPrev({ ...go('culprit', at.room('selfie')), ms: 1200 }),
      { ...does('authority', 'film'), ms: 2400 },
      withPrev(say('authority', 'Everybody say rent!')),
      sting('reveal'),
      withPrev(face('witness', 'happy')),
      withPrev(face('owner', 'happy')),
      catchCam('authority'),
      withPrev(face('authority', 'cross')),
      say('authority', 'Again. Without the dance.'),
      say('culprit', 'That was without the dance.'),
    ]),
  },
  acting: [
    { who: 'gymbro', fromS: 0.4, toS: 9.5, clip: 'dance-party' },
    { who: 'nightowl', fromS: 3.2, toS: 9.5, clip: 'dance-groove' },
    { who: 'freeloader', fromS: 0.4, toS: 9.5, clip: 'cheer' },
    { who: 'billpayer', fromS: 0.4, toS: 9.5, clip: 'receive' },
  ],
  props: [{ kind: 'flash', fromS: 16.7, toS: 17.0, x: DECK.x + 0.2, y: 1.5, z: DECK.z + 2.4 }],
};

/* ------------------------------------------------------------- home again */

/**
 * Home in the snow, the running gag paid off ("Home by one"), nobody with
 * the key but the one who always pays, a hug on the step, and the phone.
 */
const WALK_HOME: Pitch2Shot = {
  id: 'walk-home',
  stage: 'street',
  page: 'index.html',
  seconds: 24,
  closeUps: ['It is four.', 'We had a plan. Not a key.', 'Same time tomorrow?'],
  /* Her sigh stays on the wide: a cut-in on her there came in over the top of her head. */
  cutIns: [
    { who: 'boss', fromS: 22.3, toS: 23.1 },
    { who: 'billpayer', fromS: 23.1, toS: 24 },
  ],
  query: 'at=home-kerb&debug=1&hour=0.9&season=winter&weather=sleet',
  keepOut: HOME_STAGE,
  camera: [
    { t: 0, pos: [-11.5, 1.5, 22.6], look: [-16.6, 1.0, 18.6] },
    { t: 6, pos: [-15.4, 1.25, 21.6], look: [-18.3, 1.0, 18.2] },
    { t: 14, pos: [-16.6, 1.35, 21.2], look: [-18.3, 1.05, 18.0] },
    { t: 20, pos: [-16.2, 1.7, 22.4], look: [-18.4, 1.1, 18.1] },
    { t: 24, pos: [-16.0, 1.6, 22.0], look: [-18.4, 1.0, 18.1] },
  ],
  scene: {
    fromS: 0.3,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: -13.4, z: PAVE_Z - 0.2, facingDeg: 270 } },
      { character: 'billpayer', start: { x: -12.8, z: PAVE_Z + 0.5, facingDeg: 270 } },
      { character: 'gymbro', start: { x: -12.2, z: PAVE_Z - 0.1, facingDeg: 270 } },
      { character: 'nightowl', start: { x: -11.6, z: PAVE_Z + 0.4, facingDeg: 270 } },
      { character: 'freeloader', start: { x: -10.8, z: PAVE_Z, facingDeg: 270 } },
    ],
    marks: {
      'room:home#boss': { x: DOOR_X + 0.4, z: PAVE_Z - 0.8, facingDeg: 160 },
      'room:home#billpayer': { x: DOOR_X - 0.5, z: PAVE_Z - 0.2, facingDeg: 120 },
      'room:home#gymbro': { x: DOOR_X + 1.2, z: PAVE_Z - 0.1, facingDeg: 230 },
      'room:home#nightowl': { x: DOOR_X - 1.1, z: PAVE_Z + 0.4, facingDeg: 100 },
      'room:home#freeloader': { x: DOOR_X + 0.6, z: PAVE_Z + 0.6, facingDeg: 200 },
    },
    entrances: {},
    beats: voiced([
      { ...go('authority', at.room('home')), ms: 4400 },
      withPrev({ ...go('witness', at.room('home')), ms: 4600 }),
      withPrev({ ...go('culprit', at.room('home')), ms: 4200 }),
      withPrev({ ...go('owner', at.room('home')), ms: 4800 }),
      withPrev({ ...go('bystander', at.room('home')), ms: 5000 }),
      withPrev(face('witness', 'sleepy')),
      withPrev(face('authority', 'sleepy')),
      say('authority', 'Home by one. As planned.'),
      face('culprit', 'smug'),
      say('culprit', 'It is four.'),
      pause(400),
      face('authority', 'cross'),
      say('authority', 'Right. Who has the key?'),
      look('culprit', 'bystander'),
      withPrev(look('authority', 'bystander')),
      withPrev(look('owner', 'bystander')),
      face('bystander', 'happy'),
      say('bystander', 'We had a plan. Not a key.'),
      look('authority', 'witness'),
      withPrev(look('culprit', 'witness')),
      withPrev(look('bystander', 'witness')),
      withPrev(look('owner', 'witness')),
      withPrev(face('witness', 'cross')),
      { ...does('witness', 'facepalm'), ms: 1400 },
      face('bystander', 'happy'),
      say('bystander', 'Same time tomorrow?'),
      pause(2200),
      face('authority', 'shock'),
      withPrev(face('witness', 'shock')),
      withPrev(face('culprit', 'shock')),
      withPrev(face('owner', 'shock')),
      withPrev(face('bystander', 'guilty')),
      pause(1600),
    ]),
  },
  acting: [
    { who: 'boss', fromS: 20.2, toS: 22.3, clip: 'hug' },
    { who: 'billpayer', fromS: 20.2, toS: 22.3, clip: 'hug' },
    { who: 'gymbro', fromS: 20.2, toS: 22.3, clip: 'hug' },
    { who: 'nightowl', fromS: 20.2, toS: 22.3, clip: 'hug' },
    { who: 'freeloader', fromS: 20.2, toS: 22.3, clip: 'hug' },
  ],
};

/** The opening hook: the hero corner at blue dusk, calm, until a snowball hits the lens. */
const SNOWBALL: Pitch2Shot = {
  id: 'snowball',
  stage: 'street',
  page: 'index.html',
  seconds: 3.4,
  query: 'at=home-kerb&debug=1&hour=17.3&season=winter',
  camera: [
    { t: 0, pos: [-4.5, 1.45, 25.2], look: [-18, 1.7, 17.4] },
    { t: 3.4, pos: [-5.1, 1.42, 24.8], look: [-18, 1.6, 17.4] },
  ],
};

/* -------------------------------------------------------------- aerials */

/** Over Market Row's rooftops as the lights come on, down to the market hall's front. */
const DUSK_AERIAL: Pitch2Shot = {
  id: 'dusk-aerial',
  stage: 'street',
  page: 'index.html',
  seconds: 6.5,
  query: 'at=home-kerb&debug=1&hour=18.1&season=winter&weather=sleet',
  camera: [
    /* In over the Row's road from the east, never across a roof, down to the hall. */
    { t: 0, pos: [118, 62, 27], look: [44, 0, 9] },
    { t: 3.2, pos: [84, 30, 26.5], look: [44, 2, 10] },
    { t: 6.5, pos: [60, 13, 26], look: [44, 3, 11] },
  ],
};

/** Night over Fairlight Square, down onto the Deep End's lit front and its queue. */
const CLUB_AERIAL: Pitch2Shot = {
  id: 'club-aerial',
  stage: 'street',
  page: 'index.html',
  seconds: 6.5,
  query: 'at=deep-end-front&debug=1&hour=21.4&season=winter&weather=sleet',
  camera: [
    { t: 0, pos: [-30, 72, 34], look: [-84, 0, -24] },
    { t: 3.2, pos: [-56, 36, 6], look: [-86, 2, -30] },
    { t: 6.5, pos: [-74, 12, -16], look: [-88.6, 3, -35] },
  ],
};

/** The small hours: the snowy city asleep, down to Number 14's one lit window. */
const LATE_AERIAL: Pitch2Shot = {
  id: 'late-aerial',
  stage: 'street',
  page: 'index.html',
  seconds: 6.5,
  query: 'at=home-kerb&debug=1&hour=0.8&season=winter&weather=sleet',
  camera: [
    /* Straight down over the Row's road, then level with the one lit window. */
    { t: 0, pos: [-18, 95, 26.5], look: [-18, 0, 19] },
    { t: 3.2, pos: [-16, 40, 26], look: [-18, 2, 18] },
    { t: 6.5, pos: [-10, 9, 25.5], look: [-18.3, 4, 17.3] },
  ],
};

/* ------------------------------------------------------------ the lift */

/** Number 14's lift, in its own frame: the door sill's middle is the origin, the car behind it. */
const IN_CAR = {
  boss: { x: -0.45, z: -1.15, facingDeg: 8 },
  gymbro: { x: 0.4, z: -1.15, facingDeg: 352 },
  nightowl: { x: 0.05, z: -0.98, facingDeg: 0 },
  billpayer: { x: 0.45, z: -0.6, facingDeg: 70 },
  freeloader: { x: -0.3, z: -0.2, facingDeg: 168 },
} as const;

/**
 * Up to the flat in Number 14's lift: five raccoons in a car for four, a
 * tail in the doors, the ride, the ding on three, and the Freeloader
 * pressing every button on his way out. Ends on the rent.
 */
const LIFT_RIDE: Pitch2Shot = {
  id: 'lift-ride',
  stage: 'lift',
  page: 'lift.html',
  seconds: 22.8,
  query: 'view=landing',
  /*
   * The landing as they pile in; then inside for the whole ride; then out
   * on the landing for the rent.
   */
  camera: [
    { t: 0, pos: [-1.2, 1.55, 3.6], look: [0.1, 1.0, -0.8], fov: 46 },
    { t: 2.9, pos: [-0.62, 1.74, 2.6], look: [0.05, 0.95, -0.8], fov: 46 },
    /*
     * The car's own corner lens, up under the ceiling at the back, over
     * their heads to the doors: the press and its light on the panel, the
     * doors shutting on the tail and bouncing back, the count, the doors
     * opening on three. Key times are eased over the shot (`keyTimeAt`):
     * these cut in at 3.6 s and out at 17.4 s of the shot.
     */
    { t: 2.95, pos: [-0.7, 2.27, -1.4], look: [0.22, 0.98, 0.05], fov: 68 },
    { t: 10, pos: [-0.69, 2.26, -1.38], look: [0.24, 0.98, 0.05], fov: 66 },
    { t: 17.9, pos: [-0.67, 2.25, -1.34], look: [0.26, 0.96, 0.1], fov: 64 },
    { t: 17.95, pos: [-1.45, 1.9, 3.75], look: [0.3, 0.95, -0.3], fov: 46 },
    { t: 22.8, pos: [-0.95, 1.6, 3.15], look: [1.05, 1.05, 1.0], fov: 46 },
  ],
  /* No cut-ins: five raccoons in one car leave no clear side; the lens pushes in on the row instead. */
  lift: [
    { atS: 0.2, press: 'call' },
    { atS: 4.4, press: 'floor', stop: 3 },
    { atS: 5.35, press: 'tail' },
    { atS: 7.05, press: 'close' },
    { atS: 16.5, press: 'floor', stop: 0 },
    { atS: 16.65, press: 'floor', stop: 1 },
    { atS: 16.8, press: 'floor', stop: 2 },
    { atS: 16.95, press: 'floor', stop: 4 },
    { atS: 17.1, press: 'floor', stop: 5 },
  ],
  scene: {
    fromS: 0.2,
    roles: ROLES,
    cast: [
      { character: 'boss', start: { x: 0.3, z: 0.6, facingDeg: 180 } },
      { character: 'gymbro', start: { x: 0.3, z: 1.15, facingDeg: 180 } },
      { character: 'nightowl', start: { x: 0.25, z: 1.7, facingDeg: 180 } },
      { character: 'billpayer', start: { x: 0.35, z: 2.25, facingDeg: 180 } },
      { character: 'freeloader', start: { x: 0.25, z: 2.8, facingDeg: 180 } },
    ],
    marks: {
      'room:car#boss': IN_CAR.boss,
      'room:car#gymbro': IN_CAR.gymbro,
      'room:car#nightowl': IN_CAR.nightowl,
      'room:car#billpayer': IN_CAR.billpayer,
      'room:car#freeloader': IN_CAR.freeloader,
      'room:tucked#freeloader': { x: -0.38, z: -0.64, facingDeg: 20 },
      'room:press#freeloader': { x: 0.3, z: -0.14, facingDeg: 90 },
      'room:sill#billpayer': { x: 0.32, z: 0.4, facingDeg: 0 },
      'room:sill#boss': { x: -0.1, z: 0.5, facingDeg: 20 },
      'room:sill#nightowl': { x: 0.1, z: 0.95, facingDeg: 40 },
      'room:sill#gymbro': { x: 0.3, z: 1.2, facingDeg: 50 },
      'room:out#billpayer': { x: 0.25, z: 0.85, facingDeg: 322 },
      'room:out#freeloader': { x: 0.75, z: 1.1, facingDeg: 320 },
      'room:out#boss': { x: 1.25, z: 1.3, facingDeg: 318 },
      'room:out#gymbro': { x: 1.75, z: 1.5, facingDeg: 316 },
      'room:out#nightowl': { x: 2.2, z: 1.75, facingDeg: 314 },
    },
    entrances: {},
    beats: voiced([
      pause(1000),
      { ...go('authority', at.room('car')), ms: 2700 },
      withPrev({ ...go('culprit', at.room('car')), ms: 2700 }),
      withPrev({ ...go('owner', at.room('car')), ms: 2700 }),
      withPrev({ ...go('witness', at.room('car')), ms: 2700 }),
      withPrev({ ...go('bystander', at.room('car')), ms: 2700 }),
      withPrev(face('culprit', 'cross')),
      face('bystander', 'happy'),
      pause(1150),
      face('bystander', 'shock'),
      withPrev(say('bystander', 'My tail!')),
      withPrev({ ...go('bystander', at.room('tucked')), ms: 700 }),
      withPrev(look('authority', 'bystander')),
      withPrev(look('witness', 'bystander')),
      withPrev(look('culprit', 'bystander')),
      withPrev(look('owner', 'bystander')),
      face('witness', 'cross'),
      withPrev(face('authority', 'cross')),
      withPrev(face('bystander', 'guilty')),
      pause(8100),
      face('bystander', 'smug'),
      { ...go('bystander', at.room('press')), ms: 500 },
      { ...go('witness', at.room('sill')), ms: 800 },
      withPrev({ ...go('culprit', at.room('sill')), ms: 800 }),
      withPrev({ ...go('authority', at.room('sill')), ms: 800 }),
      withPrev({ ...go('owner', at.room('sill')), ms: 800 }),
      { ...go('witness', at.room('out')), ms: 800 },
      withPrev({ ...go('culprit', at.room('out')), ms: 1000 }),
      withPrev({ ...go('authority', at.room('out')), ms: 900 }),
      withPrev({ ...go('owner', at.room('out')), ms: 1000 }),
      withPrev({ ...go('bystander', at.room('out')), ms: 1300 }),
      withPrev(face('witness', 'cross')),
      withPrev(say('witness', 'Why are you like this?')),
      pause(1700),
      face('authority', 'shock'),
      withPrev(face('witness', 'shock')),
      withPrev(face('culprit', 'shock')),
      withPrev(face('owner', 'shock')),
      withPrev(face('bystander', 'guilty')),
      pause(1700),
    ]),
  },
  acting: [
    { who: 'billpayer', fromS: 3.95, toS: 4.95, clip: 'press-button' },
    { who: 'freeloader', fromS: 5.4, toS: 6.2, clip: 'react-jump' },
    { who: 'billpayer', fromS: 6.55, toS: 7.55, clip: 'press-button' },
    { who: 'gymbro', fromS: 9.0, toS: 15.6, clip: 'pose-arms-folded' },
    { who: 'freeloader', fromS: 16.4, toS: 17.25, clip: 'button-mash' },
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
  seconds: 5.5,
  query: 'card=open',
  card: MOTTO,
};

const CLOSE_CARD: Pitch2Shot = {
  id: 'card-close',
  stage: 'card',
  page: 'film2-card.html',
  seconds: 5.5,
  query: 'card=close',
  card: ['ROOMATE', MOTTO[0], MOTTO[1]],
};

/** The player on the snowy Row at dusk, with the HUD and a thumb on the stick. */
const PLAY_STREET: Pitch2Shot = {
  id: 'play-street',
  stage: 'play',
  page: 'index.html',
  seconds: 7,
  query: 'at=home-kerb&debug=1&hour=17.7&season=winter&weather=sleet',
  touches: [
    { fromS: 0.6, toS: 5.0, stick: [-0.95, -0.1] },
    { fromS: 5.0, toS: 6.6, stick: [-0.6, -0.75] },
  ],
};

/**
 * The train, played: Go, the airport row, and the ride the game plays on its
 * own from there. Platform, doors, a seat, the carriage (the arguing pair,
 * the calm pair, the can), the far platform, and out. Nothing staged.
 */
const PLAY_TRAIN: Pitch2Shot = {
  id: 'play-train',
  stage: 'play',
  page: 'index.html',
  /* The two taps, then the whole ride (`trainRideSeconds`, 72.7 s at a 16 s cruise). */
  seconds: 77,
  query: 'at=home-kerb&debug=1&hour=19.2&season=winter&weather=sleet',
  touches: [
    { fromS: 0.7, toS: 1.5, tap: 'go-slot' },
    { fromS: 2.3, toS: 3.1, tap: 'go-to-riverside-international' },
  ],
};

/** The film in order. */
/* ------------------------------------------------------------ the mall */

/**
 * Supper on the mall's top floor on the way to the train (the founder,
 * 16 December: inside views wherever the story goes, restaurants with
 * raccoon diners). In off the gallery through Long Pull's door, down the
 * aisle between the counters to the pass: the lanterns, the neon line and
 * the menus overhead, raccoons slurping either side.
 */
const NOODLE_BAR: Pitch2Shot = {
  id: 'noodle-bar',
  stage: 'mall',
  page: 'mall.html',
  seconds: 6,
  query: 'panel=off&hour=19&view=r-long-pull',
  camera: [
    { t: 0, pos: [16.9, 12.9, -8.2], look: [18.15, 12.4, -16], fov: 56 },
    { t: 2.6, pos: [17.95, 12.72, -11.3], look: [18.15, 12.3, -19.2], fov: 58 },
    { t: 6, pos: [18.25, 12.58, -14.1], look: [18.7, 12.2, -21], fov: 60 },
  ],
};

/** Next door, Doughwheel: a slow slide across the room past the tables with their pizzas. */
const PIZZA_ROOM: Pitch2Shot = {
  id: 'pizza-room',
  stage: 'mall',
  page: 'mall.html',
  seconds: 5,
  query: 'panel=off&hour=19&view=r-doughwheel',
  camera: [
    { t: 0, pos: [9.0, 12.7, -12.3], look: [11.4, 12.15, -19], fov: 60 },
    { t: 5, pos: [12.2, 12.62, -13.4], look: [9.9, 12.1, -19.6], fov: 60 },
  ],
};

export const PITCH2_SHOTS: readonly Pitch2Shot[] = [
  SNOWBALL,
  OPEN_CARD,
  CITY_AERIAL,
  HERO_CORNER,
  PLAY_STREET,
  DUSK_AERIAL,
  MARKET,
  NOODLE_BAR,
  PIZZA_ROOM,
  SQUARE,
  STATION_AERIAL,
  STATION_HALL,
  TRAIN_DOOR,
  PLAY_TRAIN,
  TRAIN_SEAT,
  CLUB_AERIAL,
  CLUB_STREET,
  CLUB_INSIDE,
  LATE_AERIAL,
  WALK_HOME,
  LIFT_RIDE,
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
