/**
 * Film 1's slot takes inside Flat 3B, the noon after the 3am theft:
 *
 * - Bedroom: the Boss finds pizza in the Freeloader's bed, sweeps his floor
 *   herself, and the last thing she picks up is a sock.
 * - Laundry: the warm sock, leg day with a basket, a crash next door, and
 *   a knock at the door.
 * - Landlord: everybody hides, the game's own card is answered "Hide", the
 *   game's own outcome says what it says, and the tail is out behind the
 *   sofa.
 *
 * Every line here is already voiced (F1-40 to F1-47). Every number on the
 * interface is one the game would show.
 */

import { ECONOMY } from '../economy.js';
import type { Blocking, PlanPoint, ShotKey } from '../comedy/directed.js';
import { CEILING_FIXTURES, SOFA_CONSOLE } from '../comedy/film1Set.js';
import { FLOOR_DIRT } from '../apartment/floorDirt.js';
import { DOOR_KNOCK_RAPS, KNOCK_REACH_DEFAULT_M, KNOCK_REACH_M } from '../clips/knock.js';
import type { InteriorObjectDef } from '../apartment/types.js';
import type { MeetSlotTake } from './meetSlots.js';
import { sweepBeats } from './sweepBlocking.js';

/** A close-up from in front of whoever is at `at`, facing `facing` degrees. */
function face(t: number, at: PlanPoint, facing: number, height = 0.84, distance = 1.9): ShotKey {
  return { t, target: [at[0], height, at[1]], azimuth: facing, pitch: 7, distance, cut: true };
}

/** When a sweep's strokes end and its dustpan starts. */
function panAt(from: number, to: number): number {
  return from + (to - from) * FLOOR_DIRT.sweepShare;
}

/* ------------------------------------------------------------ bedroom */

const BED_DOOR: PlanPoint = [6.0, 6.25];
const BOSS_MARK: PlanPoint = [5.85, 6.95];
const BED_SOCK: PlanPoint = [5.72, 7.26];
const BED_SWEEP = { from: 10.6, to: 17.2 } as const;
const BED_SWEEPING = sweepBeats('bedroom-b', BED_SWEEP.from, BED_SWEEP.to, 'frustrated');
const BED_END = 20.0;

const BEDROOM_BOSS: readonly Blocking[] = [
  { from: 0, to: 2.4, path: [[6.0, 5.35], BED_DOOR, BOSS_MARK], expression: 'neutral' },
  {
    from: 2.4,
    to: 3.3,
    at: BOSS_MARK,
    look: 'freeloader',
    clip: 'hands-hips',
    expression: 'angry',
  },
  {
    from: 3.3,
    to: 6.8,
    at: BOSS_MARK,
    look: 'freeloader',
    clip: 'argue-point',
    expression: 'angry',
  },
  {
    from: 6.8,
    to: 10.0,
    at: BOSS_MARK,
    look: 'freeloader',
    clip: 'facepalm',
    expression: 'frustrated',
  },
  { from: 10.0, to: BED_SWEEP.from, path: [BOSS_MARK, [5.9, 7.6], BED_SWEEPING.start] },
  ...BED_SWEEPING.beats,
  {
    from: BED_SWEEP.to,
    to: BED_END,
    at: BED_SWEEPING.end,
    look: BED_SOCK,
    clip: 'pick-up',
    held: 'sock',
    expression: 'side-eye',
  },
];

const IN_BED = { rest: 'bed-b', restPose: 'lie' } as const;

const BEDROOM_FREELOADER: readonly Blocking[] = [
  { from: 0, to: 6.6, at: [6.8, 7.78], ...IN_BED, expression: 'asleep' },
  { from: 6.6, to: 10.4, at: [6.8, 7.78], ...IN_BED, expression: 'sleepy' },
  {
    from: 10.4,
    to: 15.0,
    at: [6.8, 7.78],
    ...IN_BED,
    action: 'eat',
    expression: 'smug',
    sauce: 0.6,
  },
  { from: 15.0, to: BED_END, at: [6.8, 7.78], ...IN_BED, expression: 'asleep', sauce: 0.6 },
];

export const MEET_BEDROOM: MeetSlotTake = {
  id: 'bedroom',
  interior: 'flat-3b',
  scene: {
    id: 'meet-bedroom',
    title: 'Meet the Roommates: pizza in the bed',
    scenarios: [],
    seconds: BED_END,
    hour: 12,
    cast: [
      { id: 'boss', blocking: BEDROOM_BOSS },
      { id: 'freeloader', blocking: BEDROOM_FREELOADER },
    ],
    lines: [],
    doors: [],
    props: [
      { id: 'bed-box', kind: 'pizza-box', at: [6.95, 0.56, 8.38], turn: 20 },
      { id: 'bed-slice', kind: 'pizza-slice', at: [6.55, 0.58, 7.88], turn: -30, takenAt: 10.6 },
    ],
    fridge: [],
    dressing: [],
    struck: CEILING_FIXTURES,
    camera: [
      /* The room from the window wall: the bed, the mess, her in the door. */
      { t: 0, target: [6.1, 0.6, 7.2], azimuth: 20, pitch: 30, distance: 3.2 },
      { t: 3.25, target: [6.0, 0.6, 7.1], azimuth: 24, pitch: 30, distance: 3.0 },
      face(3.3, BOSS_MARK, 40, 0.84, 2.0),
      { t: 6.75, target: [BOSS_MARK[0], 0.84, BOSS_MARK[1]], azimuth: 44, pitch: 9, distance: 1.9 },
      /* Him, under the covers, not moving for this. */
      { t: 6.8, target: [6.8, 0.62, 7.2], azimuth: 300, pitch: 26, distance: 2.3, cut: true },
      { t: 10.35, target: [6.8, 0.62, 7.2], azimuth: 304, pitch: 26, distance: 2.15 },
      /* She sweeps his floor; he eats the evidence behind her. */
      { t: 10.4, target: [6.1, 0.45, 7.4], azimuth: 100, pitch: 28, distance: 2.8, cut: true },
      { t: BED_SWEEP.to - 0.05, target: [6.0, 0.4, 7.0], azimuth: 106, pitch: 28, distance: 2.6 },
      /* And the last thing on his floor. */
      {
        t: BED_SWEEP.to,
        target: [5.85, 0.4, 7.1],
        azimuth: 80,
        pitch: 20,
        distance: 2.0,
        cut: true,
      },
      { t: BED_END, target: [5.85, 0.45, 7.1], azimuth: 84, pitch: 20, distance: 1.9 },
    ],
  },
  script: {
    player: 'boss',
    day: 6,
    minutes: [12 * 60, 12 * 60 + 6],
    purseMinor: 4_200,
    meters: { health: [82, 82], hunger: [58, 56], sanity: [61, 52] },
    rooms: [{ t: 0, name: 'Bedroom B' }],
    closeUps: [
      { from: 3.3, to: 10.4 },
      { from: BED_SWEEP.to, to: BED_END + 1 },
    ],
    stick: [{ from: 0, to: 2.4 }],
    taps: [],
    typing: [],
  },
  night: false,
  stage: {
    devices: [],
    sweeps: [{ patch: 'bedroom-b', from: BED_SWEEP.from, to: BED_SWEEP.to }],
    floor: { 'bedroom-b': 100, living: 30, kitchen: 40, hall: 12 },
    things: [{ kind: 'sock', at: BED_SOCK, turn: 1.1, until: BED_SWEEP.to + 0.95 }],
  },
  voices: [
    { id: 'F1-41', who: 'boss', at: 3.4 },
    { id: 'F1-42', who: 'freeloader', at: 7.0 },
  ],
  sounds: [
    { at: 10.7, sound: 'scrub' },
    { at: panAt(BED_SWEEP.from, BED_SWEEP.to) + 1.0, sound: 'bin' },
    { at: BED_SWEEP.to + 0.95, sound: 'pick-up' },
  ],
  title: { at: 0.6, place: 'Bedroom B', detail: 'Flat 3B · 12:00' },
};

/* ------------------------------------------------------------ laundry */

const WASHER_MARK: PlanPoint = [13.4, 5.5];
const GYM_MARK: PlanPoint = [12.55, 5.5];
const OWL_SNACK: PlanPoint = [11.2, 5.45];
const LAUNDRY_SOCK: PlanPoint = [13.72, 5.62];
const CRASH = 10.6;
const KNOCK = 16.9;
const LAUNDRY_END = 18.0;

const LAUNDRY_BILL: readonly Blocking[] = [
  {
    from: 0,
    to: 2.0,
    at: WASHER_MARK,
    look: LAUNDRY_SOCK,
    clip: 'pick-up',
    held: 'sock',
    expression: 'neutral',
  },
  { from: 2.0, to: 4.9, at: WASHER_MARK, facing: 20, clip: 'sock-sniff', expression: 'frustrated' },
  {
    from: 4.9,
    to: 7.4,
    at: WASHER_MARK,
    look: 'gymbro',
    clip: 'eye-roll',
    expression: 'frustrated',
  },
  {
    from: 7.4,
    to: CRASH,
    at: WASHER_MARK,
    facing: 60,
    clip: 'fold-laundry',
    expression: 'neutral',
  },
  {
    from: CRASH,
    to: 12.1,
    at: WASHER_MARK,
    facing: 270,
    clip: 'double-take',
    expression: 'surprised',
  },
  { from: 12.1, to: 13.4, at: WASHER_MARK, facing: 330, clip: 'talk', expression: 'neutral' },
  {
    from: 13.4,
    to: KNOCK,
    at: WASHER_MARK,
    look: 'gymbro',
    clip: 'facepalm',
    expression: 'frustrated',
  },
  {
    from: KNOCK,
    to: LAUNDRY_END,
    at: WASHER_MARK,
    facing: 270,
    clip: 'caught-freeze',
    expression: 'surprised',
  },
];

const LAUNDRY_GYM: readonly Blocking[] = [
  { from: 0, to: 4.8, at: GYM_MARK, facing: 20, clip: 'basket-squat', expression: 'happy' },
  { from: 4.8, to: 8.4, at: GYM_MARK, facing: 15, clip: 'basket-squat', expression: 'smug' },
  { from: 8.4, to: CRASH, at: GYM_MARK, facing: 15, clip: 'pose-flex', expression: 'smug' },
  {
    from: CRASH,
    to: 13.2,
    at: GYM_MARK,
    facing: 270,
    clip: 'double-take',
    expression: 'surprised',
  },
  { from: 13.2, to: KNOCK, at: GYM_MARK, facing: 20, clip: 'broom-guitar', expression: 'happy' },
  {
    from: KNOCK,
    to: LAUNDRY_END,
    at: GYM_MARK,
    facing: 270,
    clip: 'caught-freeze',
    expression: 'surprised',
  },
];

/* The running joke, in the back of the shot: the Freeloader, eating. */
const LAUNDRY_FREELOADER: readonly Blocking[] = [
  { from: 0, to: 5.8, at: [9.9, 5.4], facing: 270, expression: 'neutral' },
  { from: 5.8, to: 7.4, path: [[9.9, 5.4], OWL_SNACK] },
  {
    from: 7.4,
    to: CRASH,
    at: OWL_SNACK,
    facing: 20,
    action: 'eat',
    expression: 'happy',
    sauce: 0.7,
  },
  {
    from: CRASH,
    to: LAUNDRY_END,
    at: OWL_SNACK,
    facing: 270,
    clip: 'double-take',
    expression: 'guilty',
    sauce: 0.7,
  },
];

export const MEET_LAUNDRY: MeetSlotTake = {
  id: 'laundry',
  interior: 'flat-3b',
  scene: {
    id: 'meet-laundry',
    title: 'Meet the Roommates: whose sock',
    scenarios: [],
    seconds: LAUNDRY_END,
    hour: 12.2,
    cast: [
      { id: 'billpayer', blocking: LAUNDRY_BILL },
      { id: 'gymbro', blocking: LAUNDRY_GYM },
      { id: 'freeloader', blocking: LAUNDRY_FREELOADER },
    ],
    lines: [],
    doors: [],
    props: [],
    fridge: [],
    dressing: [],
    struck: CEILING_FIXTURES,
    camera: [
      /* The nook from Bedroom C's side: the washer, the two of them. */
      { t: 0, target: [13.1, 0.55, 5.55], azimuth: 345, pitch: 22, distance: 3.0 },
      face(2.0, WASHER_MARK, 20, 0.86, 1.8),
      {
        t: 4.85,
        target: [WASHER_MARK[0], 0.86, WASHER_MARK[1]],
        azimuth: 24,
        pitch: 8,
        distance: 1.7,
      },
      face(4.9, GYM_MARK, 15, 0.8, 2.1),
      { t: 7.35, target: [GYM_MARK[0], 0.78, GYM_MARK[1]], azimuth: 18, pitch: 8, distance: 2.0 },
      /* Down the corridor from the nook: the Freeloader eating at the far end. */
      { t: 7.4, target: [11.4, 0.7, 5.5], azimuth: 90, pitch: 34, distance: 2.6, cut: true },
      { t: 12.05, target: [11.2, 0.7, 5.5], azimuth: 90, pitch: 32, distance: 2.7 },
      face(12.1, WASHER_MARK, 330, 0.86, 1.8),
      {
        t: 13.35,
        target: [WASHER_MARK[0], 0.86, WASHER_MARK[1]],
        azimuth: 332,
        pitch: 8,
        distance: 1.75,
      },
      /* Broom guitar, then the knock. */
      { t: 13.4, target: [12.9, 0.6, 5.5], azimuth: 350, pitch: 18, distance: 2.6, cut: true },
      { t: LAUNDRY_END, target: [12.9, 0.6, 5.5], azimuth: 352, pitch: 18, distance: 2.3 },
    ],
  },
  script: {
    player: 'billpayer',
    day: 6,
    minutes: [12 * 60 + 10, 12 * 60 + 13],
    purseMinor: 4_200,
    meters: { health: [80, 80], hunger: [55, 54], sanity: [58, 50] },
    rooms: [{ t: 0, name: 'Laundry nook' }],
    closeUps: [
      { from: 2.0, to: 7.4 },
      { from: 12.1, to: 13.4 },
    ],
    stick: [],
    taps: [],
    typing: [],
  },
  night: false,
  stage: {
    devices: [],
    sweeps: [],
    floor: { living: 30, kitchen: 40, hall: 12 },
    things: [{ kind: 'sock', at: LAUNDRY_SOCK, turn: 0.4, until: 0.95 }],
  },
  voices: [
    { id: 'F1-40', who: 'billpayer', at: 2.1 },
    { id: 'F1-43', who: 'gymbro', at: 5.2 },
    { id: 'F1-44', who: 'billpayer', at: 12.2 },
  ],
  sounds: [
    { at: 0.95, sound: 'pick-up' },
    { at: 7.6, sound: 'cloth' },
    { at: CRASH, sound: 'clatter' },
    { at: KNOCK, sound: 'knock' },
  ],
  title: { at: 0.6, place: 'Laundry nook', detail: 'Flat 3B · 12:10' },
};

/* ------------------------------------------------------------ landlord */

const HALL_BOSS: PlanPoint = [1.55, 2.75];
const BOSS_HIDE: PlanPoint = [0.75, 1.3];
const TAIL_HIDE: PlanPoint = [5.15, 4.62];
const FAN_HIDE: PlanPoint = [7.35, 2.3];
/** The flat's standing fan, pulled out from the table so there is room to hide behind it. */
const FAN: InteriorObjectDef = {
  id: 'fan-standing',
  kind: 'standing-fan',
  room: 'living',
  x: 7.35,
  z: 1.6,
  width: 0.42,
  depth: 0.42,
  height: 1.25,
  rotation: 0,
  solid: true,
};
const STAND_HIDE: PlanPoint = [3.75, 0.62];
const ON_MAT: PlanPoint = [0.6, 2.7];
/** At arm's length off the leaf, so his knuckles land on it. */
const OUTSIDE: PlanPoint = [0.05 - (KNOCK_REACH_M.landlord ?? KNOCK_REACH_DEFAULT_M), 2.7];
const HIDDEN = 2.6;
const DOOR_OPENS = 4.6;
const CARD = 5.6;
const ANSWER = 9.4;
const DONE = 12.2;
const STANDS = 13.4;
const LEAVES = 17.6;
const SHUT = 20.0;
const LAMP_LINE = 20.1;
const LANDLORD_END = 24.0;

const LANDLORD_BOSS: readonly Blocking[] = [
  { from: 0, to: HIDDEN - 0.6, at: HALL_BOSS, facing: 90, clip: 'talk', expression: 'surprised' },
  { from: HIDDEN - 0.6, to: HIDDEN, path: [HALL_BOSS, BOSS_HIDE] },
  {
    from: HIDDEN,
    to: STANDS + 0.4,
    at: BOSS_HIDE,
    facing: 270,
    clip: 'crouch-hide',
    expression: 'embarrassed',
  },
  {
    from: STANDS + 0.4,
    to: SHUT,
    at: BOSS_HIDE,
    look: 'landlord',
    clip: 'caught-freeze',
    expression: 'embarrassed',
  },
  { from: SHUT, to: SHUT + 0.8, path: [BOSS_HIDE, [2.6, 1.6]] },
  {
    from: SHUT + 0.8,
    to: LANDLORD_END,
    at: [2.6, 1.6],
    look: [2.9, 1.1],
    clip: 'talk',
    expression: 'frustrated',
  },
];

const LANDLORD_FREELOADER: readonly Blocking[] = [
  { from: 0, to: 0.9, at: [4.6, 3.0], facing: 270, expression: 'surprised', sauce: 0.6 },
  { from: 0.9, to: HIDDEN, path: [[4.6, 3.0], [5.6, 3.4], [5.6, 4.6], TAIL_HIDE], sauce: 0.6 },
  {
    from: HIDDEN,
    to: STANDS,
    at: TAIL_HIDE,
    facing: 270,
    clip: 'crouch-hide',
    expression: 'guilty',
    sauce: 0.6,
  },
  {
    from: STANDS,
    to: LEAVES,
    at: TAIL_HIDE,
    look: 'landlord',
    clip: 'shrug',
    expression: 'embarrassed',
    sauce: 0.6,
  },
  {
    from: LEAVES,
    to: LANDLORD_END,
    at: TAIL_HIDE,
    look: 'boss',
    clip: 'listen',
    expression: 'guilty',
    sauce: 0.6,
  },
];

const LANDLORD_GYM: readonly Blocking[] = [
  { from: 0, to: 1.0, at: [6.3, 1.7], facing: 270, expression: 'surprised' },
  { from: 1.0, to: HIDDEN, path: [[6.3, 1.7], [6.6, 1.95], FAN_HIDE] },
  {
    from: HIDDEN,
    to: SHUT,
    at: FAN_HIDE,
    facing: 180,
    clip: 'hide-behind-back',
    expression: 'smug',
  },
  { from: SHUT, to: LANDLORD_END, at: FAN_HIDE, look: 'boss', clip: 'listen', expression: 'happy' },
];

const LANDLORD_BILL: readonly Blocking[] = [
  { from: 0, to: 0.8, at: [3.2, 1.75], facing: 270, expression: 'surprised' },
  { from: 0.8, to: HIDDEN, path: [[3.2, 1.75], STAND_HIDE] },
  {
    from: HIDDEN,
    to: SHUT,
    at: STAND_HIDE,
    facing: 270,
    clip: 'crouch-hide',
    expression: 'embarrassed',
  },
  {
    from: SHUT,
    to: LANDLORD_END,
    at: STAND_HIDE,
    look: 'boss',
    clip: 'eye-roll',
    expression: 'frustrated',
  },
];

const LANDLORD_LANDLORD: readonly Blocking[] = [
  /* Facing the door: four raps, then he waits square to it, not turned away. */
  { from: 0, to: DOOR_OPENS, at: OUTSIDE, facing: 90, clip: 'door-knock', expression: 'neutral' },
  { from: DOOR_OPENS, to: CARD, path: [OUTSIDE, ON_MAT], expression: 'neutral' },
  {
    from: CARD,
    to: ANSWER + 0.6,
    at: ON_MAT,
    facing: 90,
    clip: 'talk',
    expression: 'neutral',
    carry: ['paper-ream'],
  },
  {
    from: ANSWER + 0.6,
    to: STANDS,
    at: ON_MAT,
    look: [5.3, 4.6],
    clip: 'double-take',
    expression: 'surprised',
    carry: ['paper-ream'],
  },
  {
    from: STANDS,
    to: LEAVES,
    at: ON_MAT,
    look: 'freeloader',
    clip: 'hands-hips',
    expression: 'angry',
    carry: ['paper-ream'],
  },
  { from: LEAVES, to: SHUT - 0.4, path: [ON_MAT, OUTSIDE] },
  { from: SHUT - 0.4, to: LANDLORD_END, at: [-1.6, 2.7], facing: 270, expression: 'neutral' },
];

export const MEET_LANDLORD: MeetSlotTake = {
  id: 'landlord',
  interior: 'flat-3b',
  scene: {
    id: 'meet-landlord',
    title: 'Meet the Roommates: the knock',
    scenarios: [],
    seconds: LANDLORD_END,
    hour: 12.25,
    cast: [
      { id: 'boss', blocking: LANDLORD_BOSS },
      { id: 'freeloader', blocking: LANDLORD_FREELOADER },
      { id: 'gymbro', blocking: LANDLORD_GYM },
      { id: 'billpayer', blocking: LANDLORD_BILL },
      { id: 'landlord', blocking: LANDLORD_LANDLORD },
    ],
    lines: [],
    doors: [{ objectId: 'door-front', opens: DOOR_OPENS, shuts: SHUT - 0.3 }],
    props: [],
    fridge: [],
    dressing: [FAN],
    /* The lamp is the crash in the laundry: it is not where it stood. */
    struck: [...SOFA_CONSOLE, ...CEILING_FIXTURES, 'lamp-floor', 'fan-standing'],
    camera: [
      /* The whisper, close. */
      face(0, HALL_BOSS, 90, 0.86, 1.8),
      {
        t: 1.95,
        target: [HALL_BOSS[0], 0.86, HALL_BOSS[1]],
        azimuth: 94,
        pitch: 8,
        distance: 1.75,
      },
      /* Everybody finds a place: wide, from the window wall. */
      { t: 2.0, target: [3.6, 0.6, 2.7], azimuth: 205, pitch: 32, distance: 5.2, cut: true },
      { t: CARD - 0.05, target: [3.4, 0.6, 2.7], azimuth: 208, pitch: 32, distance: 5.0 },
      /* He is in, with the paper. */
      {
        t: CARD,
        target: [ON_MAT[0], 0.9, ON_MAT[1]],
        azimuth: 80,
        pitch: 6,
        distance: 2.0,
        cut: true,
      },
      { t: DONE - 0.05, target: [ON_MAT[0], 0.9, ON_MAT[1]], azimuth: 84, pitch: 6, distance: 1.8 },
      /* What he saw. */
      { t: DONE, target: [5.4, 0.3, 4.6], azimuth: 135, pitch: 18, distance: 2.1, cut: true },
      { t: STANDS - 0.05, target: [5.4, 0.3, 4.6], azimuth: 132, pitch: 18, distance: 1.95 },
      face(STANDS, TAIL_HIDE, 250, 0.8, 2.0),
      {
        t: LEAVES - 0.05,
        target: [TAIL_HIDE[0], 0.8, TAIL_HIDE[1]],
        azimuth: 246,
        pitch: 8,
        distance: 1.9,
      },
      /* He goes; the room comes out. */
      { t: LEAVES, target: [2.6, 0.7, 2.6], azimuth: 200, pitch: 26, distance: 4.4, cut: true },
      { t: LAMP_LINE - 0.05, target: [2.6, 0.7, 2.4], azimuth: 204, pitch: 26, distance: 4.2 },
      face(LAMP_LINE, [2.6, 1.6], 330, 0.86, 1.9),
      { t: LANDLORD_END, target: [2.6, 0.86, 1.6], azimuth: 334, pitch: 8, distance: 1.8 },
    ],
  },
  script: {
    player: 'boss',
    day: 6,
    minutes: [12 * 60 + 14, 12 * 60 + 19],
    purseMinor: 4_200,
    meters: { health: [80, 80], hunger: [55, 54], sanity: [50, 36] },
    rooms: [{ t: 0, name: 'Entrance hall' }],
    closeUps: [
      { from: 0, to: 2.0 },
      { from: DONE, to: LEAVES },
      { from: LAMP_LINE, to: LANDLORD_END + 1 },
    ],
    stick: [{ from: HIDDEN - 0.6, to: HIDDEN }],
    taps: [
      { t: ANSWER, target: 'confrontation-choice-hide' },
      { t: DONE - 0.4, target: 'confrontation-done' },
    ],
    typing: [],
  },
  night: false,
  stage: {
    /* He backs into the fan to hide behind it, and knocks it on: the bills go. */
    devices: [{ at: HIDDEN + 0.2, objectId: 'fan-standing', setting: 3 }],
    sweeps: [],
    floor: { living: 40, kitchen: 40, hall: 12 },
    things: [],
  },
  confrontation: {
    id: 'landlord-eviction',
    from: CARD,
    answer: 'hide',
    answerAt: ANSWER,
    doneAt: DONE,
    owedMinor: ECONOMY.rentAmount,
  },
  voices: [
    { id: 'F1-45', who: 'boss', at: 0.3 },
    { id: 'F1-46', who: 'freeloader', at: STANDS + 0.4 },
    { id: 'F1-47', who: 'boss', at: LAMP_LINE + 0.3 },
  ],
  sounds: [
    /* The recording is all four raps of `door-knock`: once, on the first. */
    { at: DOOR_KNOCK_RAPS.soundAt, sound: 'knock' },
    { at: DOOR_OPENS, sound: 'door-open' },
    { at: SHUT - 0.3, sound: 'door-close' },
  ],
  title: { at: 2.4, place: 'Front door', detail: 'Flat 3B · 12:14' },
};
