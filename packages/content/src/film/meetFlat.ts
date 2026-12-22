/**
 * Film 1's scenes in Flat 3B, as the game stages them (`DirectedScene`):
 * the fridge-light hook, the morning, the 3am thief and the evening. The
 * film page mounts each on the flat with the game's own interface over it
 * and drives the scene clock from the film's frame (`apps/client/src/film1`).
 *
 * The 3am thief is the game's own scene (`kitchen3amPlay`), cast as the
 * game casts it and played to the excuse that flops, every line of it
 * already voiced. Nothing here is a number the game would not show.
 */

import { kitchen3amPlay, KITCHEN_3AM_FREEZE } from '../comedy/kitchen3amPlay.js';
import type {
  Blocking,
  DirectedLine,
  DirectedScene,
  PlanPoint,
  ShotKey,
} from '../comedy/directed.js';
import type { FilmHold, ReelScript } from '../comedy/film.js';
import { CEILING_FIXTURES } from '../comedy/film1Set.js';
import {
  MEET_LINES,
  NIGHT_HOLD_SECONDS,
  meetSet,
  type MeetLine,
  type MeetSetId,
} from './meetRoommates.js';

/** A flat set: the scene, the interface's script, and how film seconds become scene seconds. */
export interface MeetFlatSet {
  readonly scene: DirectedScene;
  readonly script: ReelScript;
  readonly night: boolean;
  /** Scene seconds at a moment of the set (seconds since the set began). */
  readonly sceneAt: (setSeconds: number) => number;
  /** The five answers, held while the scene clock stands still. */
  readonly hold?: FilmHold;
}

/** The voiced lines that fall in a set, as the scene's own lines (they turn heads and move mouths). */
function linesIn(set: MeetSetId, sceneAt: (s: number) => number): readonly DirectedLine[] {
  const { from, to } = meetSet(set);
  return MEET_LINES.filter((line: MeetLine) => line.at >= from && line.at < to).map((line) => ({
    who: line.who,
    from: sceneAt(line.at - from),
    to: sceneAt(line.at - from) + 2.4,
    text: line.text,
    tone: 'say',
  }));
}

/**
 * Close shots framed for the raccoons' real size: a face shot stands back
 * far enough to hold the head and shoulders, and aims at the eyes rather
 * than the chest. Wide and high keys, and anything aimed above a raccoon's
 * eyes (the cat on the counter), are left as they are.
 */
function framed(keys: readonly ShotKey[]): readonly ShotKey[] {
  return keys.map((key) =>
    key.pitch < 15 && key.target[1] <= 1.0 && key.follow === undefined
      ? {
          ...key,
          target: [key.target[0], key.target[1] + 0.22, key.target[2]],
          distance: Math.max(1.85, key.distance * 1.6),
        }
      : key,
  );
}

/* ------------------------------------------------------------ 3am */

const THIEF_CAST = { thief: 'freeloader', owner: 'gymbro', third: 'billpayer' } as const;
const NIGHT_PLAY = kitchen3amPlay(THIEF_CAST, { choice: 'excuse', landed: false }).scene;

/** The night script the interface plays over both 3am sets. */
function nightScript(closeUps: ReelScript['closeUps'], taps: ReelScript['taps']): ReelScript {
  return {
    player: 'freeloader',
    day: 3,
    minutes: [3 * 60 + 19, 3 * 60 + 23],
    purseMinor: 1_200,
    meters: { health: [70, 70], hunger: [18, 44], sanity: [52, 46] },
    rooms: [
      { t: 0, name: 'Hall' },
      { t: 3.5, name: 'Kitchen' },
    ],
    closeUps,
    stick: [{ from: 0.2, to: 5.8 }],
    taps,
    typing: [],
  };
}

/* The hook: black, the fridge opens, its light on his face mid-bite, freeze. */
const HOOK_FROM = 5.2;
const HOOK_FREEZE = 9.25;

function hookBlocking(beats: readonly Blocking[]): readonly Blocking[] {
  /* He eats turned to the lens, in the fridge's light. */
  return beats.map((beat) =>
    beat.from >= 8.2 && beat.to <= 13.6 ? { ...beat, facing: 128 } : beat,
  );
}

const HOOK_CAMERA: readonly ShotKey[] = [
  { t: HOOK_FROM, target: [8.6, 1.0, 1.3], azimuth: 18, pitch: 12, distance: 2.4 },
  { t: 8.15, target: [8.6, 1.0, 1.25], azimuth: 22, pitch: 10, distance: 1.75 },
  { t: 8.2, target: [8.64, 0.86, 1.6], azimuth: 134, pitch: 5, distance: 1.12, cut: true },
  { t: HOOK_FREEZE, target: [8.64, 0.86, 1.6], azimuth: 130, pitch: 4, distance: 0.98 },
];

export const MEET_HOOK: MeetFlatSet = {
  scene: {
    ...NIGHT_PLAY,
    id: 'meet-hook',
    lines: [],
    cast: NIGHT_PLAY.cast.map((member) =>
      member.id === 'freeloader' ? { ...member, blocking: hookBlocking(member.blocking) } : member,
    ),
    camera: framed(HOOK_CAMERA),
  },
  script: { ...nightScript([{ from: 0, to: 9 }], []), stick: [] },
  night: true,
  sceneAt: (s) => Math.min(HOOK_FROM + s, HOOK_FREEZE),
};

/* The centrepiece: the whole scene, the freeze held on the five answers. */
const HOLD: FilmHold = {
  at: KITCHEN_3AM_FREEZE,
  seconds: NIGHT_HOLD_SECONDS,
  bit: 'midnight-thief',
  answer: 'excuse',
};

function heldAt(s: number): number {
  if (s < HOLD.at) return s;
  if (s < HOLD.at + HOLD.seconds) return HOLD.at;
  return s - HOLD.seconds;
}

/** Faces on the punchlines: the owner's "At 3am?", the sauce, the thief's face. */
const NIGHT_CLOSE: readonly ShotKey[] = [
  { t: 17.7, target: [10.1, 0.86, 2.28], azimuth: -58, pitch: 6, distance: 1.25, cut: true },
  { t: 19.6, target: [10.1, 0.86, 2.28], azimuth: -62, pitch: 6, distance: 1.15 },
  { t: 19.9, target: [9.35, 0.95, 2.0], azimuth: 10, pitch: 22, distance: 3.4, cut: true },
  { t: 22.9, target: [9.25, 0.95, 1.95], azimuth: 14, pitch: 20, distance: 3.0 },
  { t: 22.95, target: [10.1, 0.86, 2.28], azimuth: -56, pitch: 6, distance: 1.2, cut: true },
  { t: 24.5, target: [10.1, 0.86, 2.28], azimuth: -60, pitch: 6, distance: 1.1 },
  { t: 24.55, target: [8.65, 0.84, 1.62], azimuth: 22, pitch: 5, distance: 1.05, cut: true },
  { t: 25.9, target: [8.65, 0.84, 1.62], azimuth: 26, pitch: 5, distance: 0.95 },
];

const NIGHT_CAMERA: readonly ShotKey[] = [
  ...NIGHT_PLAY.camera.filter((key) => key.t < 17.6),
  ...NIGHT_CLOSE,
];

const NIGHT_SET = meetSet('night');
const TAP_AT = HOLD.at + HOLD.seconds - 1.1;

export const MEET_NIGHT: MeetFlatSet = {
  scene: {
    ...NIGHT_PLAY,
    id: 'meet-night',
    seconds: Math.min(NIGHT_PLAY.seconds, NIGHT_SET.to - NIGHT_SET.from - HOLD.seconds),
    camera: framed(NIGHT_CAMERA),
  },
  script: nightScript(
    [{ from: HOLD.at - 0.6, to: 60 }],
    [{ t: TAP_AT, target: `comedy-answer-${HOLD.answer}` }],
  ),
  night: true,
  sceneAt: heldAt,
  hold: HOLD,
};

/* ------------------------------------------------------------ morning */

const BED_B: PlanPoint = [6.8, 7.5];
const BED_A: PlanPoint = [1.2, 7.5];
const BED_C: PlanPoint = [12.6, 8.0];
const BESIDE_BED: PlanPoint = [5.75, 7.3];
const BATH_DOOR: PlanPoint = [10.35, 5.55];
const QUEUE_2: PlanPoint = [9.7, 5.5];
const QUEUE_3: PlanPoint = [9.05, 5.5];
const MIRROR: PlanPoint = [9.95, 7.05];
const SOFA: PlanPoint = [4.2, 3.9];

/* Seconds into the morning set: the beats. */
const WAKE_NO = 0;
const WAKE_BP = 0.8;
const WAKE_BOSS = 1.6;
const UP = 2.4;
const TO_BATH = 6.6;
const AT_BATH = 9.4;
const LAPSE = 11.6;
const LAPSE_BP = 12.2;
const LAPSE_FL = 15.2;
const CLOSE_FL = 16.2;
const GIVES_UP = 19.6;
const PHONE = 20.2;
const CAT = 29.4;
const MORNING_END = 33.2;

const MORNING_OWL: readonly Blocking[] = [
  {
    from: WAKE_NO,
    to: UP,
    at: BED_B,
    rest: 'bed-b',
    restPose: 'lie',
    action: 'lie',
    clip: 'sleep-bed',
    expression: 'sleepy',
  },
  { from: UP, to: TO_BATH, at: BESIDE_BED, facing: 140, expression: 'sleepy', clip: 'talk' },
  {
    from: TO_BATH,
    to: AT_BATH,
    path: [BESIDE_BED, [6.0, 6.5], [6.0, 5.5], [9.6, 5.5], BATH_DOOR],
    expression: 'sleepy',
  },
  { from: AT_BATH, to: PHONE, at: BATH_DOOR, facing: 0, look: 'gymbro', expression: 'frustrated' },
  {
    from: PHONE,
    to: MORNING_END,
    at: BATH_DOOR,
    facing: 200,
    clip: 'phone-type',
    fallback: 'phone',
    expression: 'neutral',
    carry: ['phone-handset'],
  },
];

const MORNING_GYM: readonly Blocking[] = [
  { from: 0, to: AT_BATH, at: MIRROR, facing: -90, clip: 'pose-flex', expression: 'smug' },
  { from: AT_BATH, to: LAPSE, at: MIRROR, facing: 165, clip: 'talk', expression: 'smug' },
  { from: LAPSE, to: MORNING_END, at: MIRROR, facing: -90, clip: 'pose-flex', expression: 'happy' },
];

const MORNING_BILL: readonly Blocking[] = [
  {
    from: 0,
    to: LAPSE_BP,
    at: BED_A,
    rest: 'bed-a',
    restPose: 'lie',
    action: 'lie',
    clip: 'sleep-bed',
    expression: 'frustrated',
  },
  {
    from: LAPSE_BP,
    to: PHONE,
    at: QUEUE_2,
    facing: 90,
    expression: 'frustrated',
    clip: 'pose-arms-folded',
    carry: ['toothbrush-set'],
  },
  {
    from: PHONE,
    to: MORNING_END,
    at: QUEUE_2,
    facing: 90,
    expression: 'neutral',
    clip: 'listen',
    carry: ['toothbrush-set'],
  },
];

const MORNING_FREELOADER: readonly Blocking[] = [
  {
    from: 0,
    to: LAPSE_FL,
    at: SOFA,
    rest: 'sofa',
    restPose: 'lie',
    action: 'lie',
    clip: 'sleep-sofa',
    expression: 'asleep',
  },
  {
    from: LAPSE_FL,
    to: CLOSE_FL,
    at: QUEUE_3,
    facing: 90,
    expression: 'sleepy',
    clip: 'talk',
    carry: ['face-towel'],
  },
  /* He gives up out loud, turned out of the line to say it to us. */
  {
    from: CLOSE_FL,
    to: GIVES_UP,
    at: QUEUE_3,
    facing: 158,
    expression: 'smug',
    clip: 'talk',
    carry: ['face-towel'],
  },
  {
    from: GIVES_UP,
    to: CAT + 2.2,
    path: [QUEUE_3, [9.0, 4.6], [6.5, 4.6], [5.75, 4.6], [5.75, 3.2], [4.4, 3.1]],
    expression: 'happy',
    carry: ['face-towel'],
  },
  {
    from: CAT + 2.2,
    to: MORNING_END,
    at: SOFA,
    rest: 'sofa',
    restPose: 'lie',
    action: 'lie',
    clip: 'sleep-sofa',
    expression: 'asleep',
  },
];

const MORNING_BOSS: readonly Blocking[] = [
  {
    from: 0,
    to: MORNING_END,
    at: BED_C,
    rest: 'bed-c',
    restPose: 'lie',
    action: 'lie',
    clip: 'sleep-bed',
    expression: 'frustrated',
  },
];

function follow(t: number, azimuth: number, distance: number, pitch: number, cut = false): ShotKey {
  return { t, follow: 'nightowl', target: [0, 0.7, 0], azimuth, pitch, distance, cut };
}

const MORNING_CAMERA: readonly ShotKey[] = [
  /* Three wake at once, a cut each on the alarm. */
  { t: WAKE_NO, target: [6.6, 0.62, 7.0], azimuth: -20, pitch: 52, distance: 2.1 },
  { t: WAKE_BP - 0.01, target: [6.6, 0.62, 7.0], azimuth: -22, pitch: 52, distance: 2.0 },
  { t: WAKE_BP, target: [1.1, 0.62, 7.0], azimuth: 20, pitch: 52, distance: 2.1, cut: true },
  { t: WAKE_BOSS - 0.01, target: [1.1, 0.62, 7.0], azimuth: 22, pitch: 52, distance: 2.0 },
  { t: WAKE_BOSS, target: [12.7, 0.62, 8.4], azimuth: 160, pitch: 52, distance: 2.1, cut: true },
  { t: UP - 0.01, target: [12.7, 0.62, 8.4], azimuth: 158, pitch: 52, distance: 2.0 },
  /* Up, and not happy about it: his face. */
  { t: UP, target: [5.75, 0.8, 7.3], azimuth: 138, pitch: 6, distance: 1.25, cut: true },
  { t: TO_BATH - 0.05, target: [5.75, 0.8, 7.3], azimuth: 132, pitch: 6, distance: 1.1 },
  /* The player walks him down the corridor. */
  follow(TO_BATH, 20, 5.2, 40, true),
  follow(AT_BATH - 0.6, 30, 4.4, 34),
  /* The Gym Bro at the mirror, over the Night Owl's shoulder. */
  { t: AT_BATH, target: [9.95, 0.92, 7.0], azimuth: 168, pitch: 8, distance: 2.3, cut: true },
  { t: LAPSE - 0.05, target: [9.95, 0.92, 7.0], azimuth: 164, pitch: 8, distance: 1.9 },
  /* The time-lapse: locked off down the corridor while the queue grows. */
  { t: LAPSE, target: [9.6, 0.75, 5.6], azimuth: -62, pitch: 18, distance: 3.6, cut: true },
  { t: CLOSE_FL - 0.05, target: [9.6, 0.75, 5.6], azimuth: -62, pitch: 18, distance: 3.6 },
  /* The Freeloader gives up, close. */
  {
    t: CLOSE_FL,
    target: [9.05, 0.82, 5.5],
    azimuth: 165,
    pitch: 6,
    distance: 1.25,
    cut: true,
  },
  { t: GIVES_UP, target: [9.05, 0.82, 5.5], azimuth: 161, pitch: 6, distance: 1.15 },
  /* The group chat on the phone, over the queue. */
  { t: PHONE, target: [10.1, 0.85, 5.4], azimuth: 200, pitch: 22, distance: 3.0, cut: true },
  { t: CAT - 0.05, target: [10.1, 0.85, 5.4], azimuth: 206, pitch: 22, distance: 3.2 },
  /* Tuesday on the counter, watching him pass. She knows. */
  { t: CAT, target: [11.5, 1.05, 2.6], azimuth: -100, pitch: 10, distance: 1.5, cut: true },
  { t: MORNING_END, target: [11.5, 1.05, 2.6], azimuth: -96, pitch: 8, distance: 0.95 },
];

const MORNING_SET: MeetSetId = 'morning';

export const MEET_MORNING: MeetFlatSet = {
  scene: {
    id: 'meet-morning',
    title: 'Meet the Roommates: morning',
    scenarios: [123, 37, 6],
    seconds: MORNING_END,
    hour: 7.2,
    cast: [
      { id: 'nightowl', blocking: MORNING_OWL },
      { id: 'gymbro', blocking: MORNING_GYM },
      { id: 'billpayer', blocking: MORNING_BILL },
      { id: 'freeloader', blocking: MORNING_FREELOADER },
      { id: 'boss', blocking: MORNING_BOSS },
    ],
    lines: linesIn(MORNING_SET, (s) => s),
    doors: [],
    props: [],
    fridge: ['fresh-milk', 'eggs-dozen', 'block-cheese', 'orange-fizz'],
    dressing: [],
    struck: CEILING_FIXTURES,
    camera: framed(MORNING_CAMERA),
    cues: [
      { at: 0.1, sound: 'alarm' },
      { at: 16.4, sound: 'stingTrombone' },
    ],
    witness: { at: [11.6, 0.92, 2.1], clip: 'sit', watches: 'freeloader' },
  },
  script: {
    player: 'nightowl',
    day: 4,
    minutes: [7 * 60 + 2, 7 * 60 + 51],
    purseMinor: 3_400,
    meters: { health: [76, 74], hunger: [40, 34], sanity: [70, 48] },
    rooms: [
      { t: 0, name: 'Bedroom' },
      { t: TO_BATH + 0.6, name: 'Hall' },
      { t: AT_BATH, name: 'Bathroom' },
      { t: CAT, name: 'Kitchen' },
    ],
    closeUps: [
      { from: WAKE_NO, to: TO_BATH },
      { from: 16.1, to: GIVES_UP },
      { from: CAT, to: MORNING_END + 1 },
    ],
    stick: [{ from: TO_BATH, to: AT_BATH }],
    taps: [
      { t: PHONE + 0.3, target: 'phone-key' },
      { t: PHONE + 1.0, target: 'phone-app-messages' },
      { t: PHONE + 1.7, target: 'phone-thread-row' },
      { t: PHONE + 7.4, target: 'phone-send' },
      { t: CAT - 0.6, target: 'phone-close' },
    ],
    typing: [
      {
        t: PHONE + 5.0,
        to: PHONE + 7.1,
        target: 'phone-compose',
        text: 'Not me. I was asleep. Allegedly.',
      },
    ],
    chat: {
      name: 'Flat 3B',
      members: ['gymbro', 'billpayer', 'freeloader', 'boss'],
      typingLead: 0.7,
      posts: [
        { t: PHONE + 2.2, from: 'gymbro', text: 'Who ate my wrap? It had my NAME on it.' },
        { t: PHONE + 3.4, from: 'boss', text: 'Thumbs up when read. Everybody.' },
        { t: PHONE + 4.4, from: 'freeloader', text: "Define 'ate'." },
        { t: PHONE + 8.2, from: 'gymbro', text: 'Suspicious.' },
      ],
    },
  },
  night: false,
  sceneAt: (s) => s,
};

/** The morning's clock spins through the time-lapse: the HUD shows the wait. */
export const MORNING_LAPSE = { from: LAPSE, to: GIVES_UP - 0.4 } as const;

/* ------------------------------------------------------------ evening */

const BILLS_SPOT: PlanPoint = [4.2, 2.6];
const GYM_SIDE: PlanPoint = [2.85, 3.55];
const BOSS_SIDE: PlanPoint = [5.55, 3.55];

const ROW = 1.6;
const GAINS = 6.2;
const STORIES = 7.9;
const ATTENTION = 10.8;
const SHARES = 13.2;
const HUG_LINE = 16.2;
const HUG = 17.6;
const CAT_SPOT = 19.4;
const EVENING_END = 21.0;

const EVENING_BILL: readonly Blocking[] = [
  { from: 0, to: ROW, at: BILLS_SPOT, facing: 0, expression: 'neutral', carry: ['paper-ream'] },
  {
    from: ROW,
    to: GAINS,
    at: BILLS_SPOT,
    facing: 0,
    clip: 'argue-point',
    expression: 'frustrated',
    carry: ['paper-ream'],
  },
  {
    from: GAINS,
    to: SHARES,
    at: BILLS_SPOT,
    facing: 0,
    clip: 'facepalm',
    expression: 'frustrated',
    carry: ['paper-ream'],
  },
  {
    from: SHARES,
    to: HUG_LINE,
    at: BILLS_SPOT,
    look: 'boss',
    clip: 'eye-roll',
    expression: 'frustrated',
  },
  { from: HUG_LINE, to: HUG, at: BILLS_SPOT, facing: 0, clip: 'talk', expression: 'embarrassed' },
  { from: HUG, to: EVENING_END, at: [4.2, 2.7], facing: 180, clip: 'hug', expression: 'happy' },
];

const EVENING_GYM: readonly Blocking[] = [
  { from: 0, to: GAINS, at: GYM_SIDE, look: 'billpayer', clip: 'listen', expression: 'neutral' },
  {
    from: GAINS,
    to: STORIES,
    at: GYM_SIDE,
    look: 'billpayer',
    clip: 'pose-flex',
    expression: 'smug',
  },
  { from: STORIES, to: HUG, at: GYM_SIDE, look: 'billpayer', clip: 'listen', expression: 'happy' },
  {
    from: HUG,
    to: EVENING_END,
    at: [3.35, 2.85],
    look: 'billpayer',
    clip: 'hug',
    expression: 'happy',
  },
];

const EVENING_OWL: readonly Blocking[] = [
  { from: 0, to: HUG - 0.6, at: SOFA, rest: 'sofa', seat: 1, action: 'sit', expression: 'neutral' },
  {
    from: HUG - 0.6,
    to: HUG,
    path: [
      [4.7, 3.45],
      [4.55, 3.4],
    ],
    expression: 'happy',
  },
  {
    from: HUG,
    to: EVENING_END,
    at: [4.65, 3.4],
    look: 'billpayer',
    clip: 'hug',
    expression: 'happy',
  },
];

const EVENING_FREELOADER: readonly Blocking[] = [
  { from: 0, to: ATTENTION, at: SOFA, rest: 'sofa', seat: 0, action: 'sit', expression: 'neutral' },
  {
    from: ATTENTION,
    to: HUG - 0.6,
    at: SOFA,
    rest: 'sofa',
    seat: 0,
    action: 'sit',
    clip: 'phone',
    fallback: 'talk',
    expression: 'smug',
  },
  {
    from: HUG - 0.6,
    to: HUG,
    path: [
      [3.8, 3.45],
      [3.95, 3.45],
    ],
    expression: 'happy',
  },
  {
    from: HUG,
    to: CAT_SPOT + 0.6,
    at: [3.8, 3.4],
    look: 'billpayer',
    clip: 'hug',
    expression: 'happy',
  },
  {
    from: CAT_SPOT + 0.6,
    to: EVENING_END,
    at: [3.95, 3.45],
    facing: 340,
    clip: 'double-take',
    expression: 'surprised',
  },
];

const EVENING_BOSS: readonly Blocking[] = [
  {
    from: 0,
    to: SHARES,
    at: BOSS_SIDE,
    look: 'billpayer',
    clip: 'hands-hips',
    expression: 'happy',
  },
  { from: SHARES, to: HUG, at: BOSS_SIDE, look: 'billpayer', clip: 'talk', expression: 'smug' },
  {
    from: HUG,
    to: EVENING_END,
    at: [5.1, 2.85],
    look: 'billpayer',
    clip: 'hug',
    expression: 'happy',
  },
];

/** A close-up from in front of whoever is at `at`, facing `facing` degrees. */
function face(t: number, at: PlanPoint, facing: number, height = 0.84, cut = true): ShotKey {
  return { t, target: [at[0], height, at[1]], azimuth: facing, pitch: 6, distance: 1.2, cut };
}

const EVENING_CAMERA: readonly ShotKey[] = [
  /* Lamplight, the five of them, the bills. Still, for a breath. */
  { t: 0, target: [4.2, 0.8, 3.4], azimuth: 200, pitch: 22, distance: 4.4 },
  { t: ROW - 0.05, target: [4.2, 0.8, 3.4], azimuth: 198, pitch: 22, distance: 4.2 },
  /* The Bill-Payer, over the sofa. */
  { t: ROW, target: [4.2, 0.9, 2.95], azimuth: 2, pitch: 12, distance: 1.9, cut: true },
  { t: GAINS - 0.05, target: [4.2, 0.9, 2.95], azimuth: 0, pitch: 12, distance: 1.6 },
  face(GAINS, GYM_SIDE, 150),
  { t: STORIES - 0.05, target: [2.85, 0.9, 3.55], azimuth: 150, pitch: 6, distance: 1.1 },
  /* From between the two standing, so nobody's shoulder is in it. */
  face(STORIES, [4.7, 3.9], 158, 0.62),
  { t: ATTENTION - 0.05, target: [4.7, 0.62, 3.9], azimuth: 155, pitch: 6, distance: 1.1 },
  face(ATTENTION, [3.75, 3.9], 203, 0.62),
  { t: SHARES - 0.05, target: [3.75, 0.62, 3.9], azimuth: 206, pitch: 6, distance: 1.1 },
  face(SHARES, BOSS_SIDE, 210),
  { t: 15.4, target: [5.55, 0.9, 3.55], azimuth: 214, pitch: 6, distance: 1.1 },
  /* Her eye-roll: the reaction, cut in. */
  face(15.45, BILLS_SPOT, 0),
  { t: HUG_LINE + 1.2, target: [4.2, 0.86, 2.95], azimuth: 2, pitch: 6, distance: 1.25 },
  /* The hug, wide and warm. */
  { t: HUG, target: [4.2, 0.85, 3.3], azimuth: 196, pitch: 18, distance: 3.6, cut: true },
  { t: CAT_SPOT, target: [4.2, 0.8, 3.5], azimuth: 192, pitch: 20, distance: 3.2 },
  /* And the warm spot on the sofa is taken. */
  {
    t: CAT_SPOT + 0.05,
    target: [3.82, 0.72, 3.72],
    azimuth: 318,
    pitch: 34,
    distance: 2.5,
    cut: true,
  },
  { t: EVENING_END, target: [3.82, 0.72, 3.72], azimuth: 322, pitch: 33, distance: 2.2 },
];

export const MEET_EVENING: MeetFlatSet = {
  scene: {
    id: 'meet-evening',
    title: 'Meet the Roommates: bills night',
    scenarios: [57],
    seconds: EVENING_END,
    hour: 21.5,
    cast: [
      { id: 'billpayer', blocking: EVENING_BILL },
      { id: 'gymbro', blocking: EVENING_GYM },
      { id: 'nightowl', blocking: EVENING_OWL },
      { id: 'freeloader', blocking: EVENING_FREELOADER },
      { id: 'boss', blocking: EVENING_BOSS },
    ],
    lines: linesIn('evening', (s) => s),
    doors: [],
    props: [],
    fridge: [],
    dressing: [],
    /* The coffee table is pushed out of it: five of them will not fit round it. */
    struck: [...CEILING_FIXTURES, 'coffee-table', 'books-coffee', 'mug-coffee', 'bowl-coffee'],
    camera: framed(EVENING_CAMERA),
    cues: [{ at: CAT_SPOT + 0.6, sound: 'stingDouble' }],
    witness: { at: [3.75, 0.45, 3.95], clip: 'loaf', watches: 'freeloader', from: CAT_SPOT - 0.6 },
  },
  script: {
    player: 'nightowl',
    day: 4,
    minutes: [21 * 60 + 30, 21 * 60 + 41],
    purseMinor: 3_400,
    meters: { health: [74, 74], hunger: [52, 56], sanity: [44, 62] },
    rooms: [{ t: 0, name: 'Living room' }],
    closeUps: [{ from: 0, to: EVENING_END + 1 }],
    stick: [],
    taps: [],
    typing: [],
  },
  night: true,
  sceneAt: (s) => s,
};

/** Every flat set, by the film's set id. */
export const MEET_FLAT: Readonly<Partial<Record<MeetSetId, MeetFlatSet>>> = {
  hook: MEET_HOOK,
  morning: MEET_MORNING,
  night: MEET_NIGHT,
  evening: MEET_EVENING,
};
