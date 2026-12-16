/**
 * Film 1's slot takes from the second unit: places and chores the main cut
 * hands over to (`MEET_TAKE_SLOTS`), each staged by the game's director on
 * the game's flat, with the flat's own working things moving to a cue
 * sheet: a socket, a fan, the AC, and the dirt on the floor.
 *
 * Every take is pure data. The takes page (`/film1takes.html`) plays it on
 * a stepped clock, so a frame is the same however it is reached.
 */

import type { CharacterId } from '../characters.js';
import type { DirectedScene, PlanPoint } from '../comedy/directed.js';
import type { ReelScript } from '../comedy/film.js';
import { CEILING_FIXTURES } from '../comedy/film1Set.js';
import { FLOOR_DIRT } from '../apartment/floorDirt.js';

/** A device switched at a moment of the take (`setDevice`). */
export interface DeviceCue {
  readonly at: number;
  readonly objectId: string;
  readonly setting: number;
}

/** A floor patch swept over a stretch of the take: strokes, then the dustpan. */
export interface SweepCue {
  readonly patch: string;
  readonly from: number;
  readonly to: number;
}

/** A thing lying on the floor until somebody's paw closes on it. */
export interface FloorThing {
  readonly kind: 'sock';
  readonly at: PlanPoint;
  readonly turn: number;
  /** Seconds it is picked up; left out, it stays. */
  readonly until?: number;
}

/** A voiced line of the take: the take's id (`assets/library/voiceover/`), whose mouth, when. */
export interface TakeVoice {
  readonly id: string;
  readonly who: CharacterId;
  readonly at: number;
}

/** A sound the mix plays at a moment: a file name in `public/assets/audio/`. */
export interface TakeSound {
  readonly at: number;
  readonly sound: string;
}

/** The family's lower-left place card. */
export interface TakePlace {
  readonly at: number;
  readonly place: string;
  readonly detail: string;
}

/**
 * The game's own confrontation card over the take: up at `from`, the thumb
 * taps the answer at `answerAt`, the outcome reads, and Done goes at `doneAt`.
 */
export interface TakeConfrontation {
  readonly id: 'landlord-eviction';
  readonly from: number;
  readonly answer: string;
  readonly answerAt: number;
  readonly doneAt: number;
  /** The rent outstanding on the paper, minor units: the game's own sum. */
  readonly owedMinor: number;
}

/** The flat's working things over a take. */
export interface SlotStage {
  readonly devices: readonly DeviceCue[];
  readonly sweeps: readonly SweepCue[];
  /** How dirty each floor patch is as the take opens, 0 to 100 (`FLOOR_DIRT`). */
  readonly floor: Readonly<Record<string, number>>;
  readonly things: readonly FloorThing[];
}

/** The interiors a take can be shot in. */
export type TakeInterior = 'flat-3b' | 'number-14-third' | 'market-row';

export interface MeetSlotTake {
  readonly id: string;
  readonly interior: TakeInterior;
  readonly scene: DirectedScene;
  readonly script: ReelScript;
  readonly night: boolean;
  readonly stage: SlotStage;
  readonly voices: readonly TakeVoice[];
  readonly sounds: readonly TakeSound[];
  readonly title?: TakePlace;
  readonly confrontation?: TakeConfrontation;
  /** The sky the take is shot under (`&weather=` on the page), when it is not the day's. */
  readonly weather?: 'sleet';
}

/* ------------------------------------------------------------ chores look */

/*
 * The look reel: one raccoon does the flat's new physical chores back to
 * back, so the look can be signed off before the takes use them. Not a
 * slot of the film.
 */

const SWEEP_A: PlanPoint = [5.05, 3.2];
const SWEEP_B: PlanPoint = [3.75, 2.95];
const PILE_AT: PlanPoint = [3.35, 2.45];
const SOCK_AT: PlanPoint = [5.3, 2.55];
const SOCKET_AT: PlanPoint = [3.3, 0.62];
const FAN_AT: PlanPoint = [7.0, 1.6];

const SWEEP_FROM = 0;
const SWEEP_TO = 8.0;
/** The strokes end and the dustpan starts here (`FLOOR_DIRT.sweepShare`). */
const PAN_AT = SWEEP_FROM + (SWEEP_TO - SWEEP_FROM) * FLOOR_DIRT.sweepShare;
const PICK = 9.4;
const PLUG = 13.2;
const FAN = 17.6;
const LOOK_END = 23.0;

export const CHORES_LOOK: MeetSlotTake = {
  id: 'chores',
  interior: 'flat-3b',
  voices: [],
  sounds: [],
  scene: {
    id: 'meet-chores-look',
    title: 'Chores: the look',
    scenarios: [],
    seconds: LOOK_END,
    hour: 12,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          {
            from: 0,
            to: 3.2,
            at: SWEEP_A,
            facing: 245,
            clip: 'sweep-floor',
            expression: 'neutral',
          },
          { from: 3.2, to: 3.9, path: [SWEEP_A, SWEEP_B] },
          {
            from: 3.9,
            to: PAN_AT,
            at: SWEEP_B,
            facing: 235,
            clip: 'sweep-floor',
            expression: 'neutral',
          },
          {
            from: PAN_AT,
            to: SWEEP_TO,
            at: [3.7, 2.8],
            look: PILE_AT,
            clip: 'dustpan',
            expression: 'neutral',
          },
          {
            from: SWEEP_TO,
            to: PICK,
            path: [
              [3.7, 2.8],
              [5.0, 2.85],
            ],
          },
          {
            from: PICK,
            to: PICK + 2.4,
            at: [5.0, 2.85],
            look: SOCK_AT,
            clip: 'pick-up',
            held: 'sock',
            expression: 'side-eye',
          },
          { from: PICK + 2.4, to: PLUG - 0.4, path: [[5.0, 2.85], [4.0, 0.75], SOCKET_AT] },
          {
            from: PLUG - 0.4,
            to: PLUG + 2.6,
            at: SOCKET_AT,
            facing: 180,
            clip: 'plug-in',
            expression: 'neutral',
          },
          { from: PLUG + 2.6, to: FAN - 0.6, path: [SOCKET_AT, [5.3, 1.3], FAN_AT] },
          {
            from: FAN - 0.6,
            to: FAN + 2.6,
            at: FAN_AT,
            facing: 0,
            clip: 'plug-in',
            expression: 'neutral',
          },
          {
            from: FAN + 2.6,
            to: LOOK_END,
            at: FAN_AT,
            look: [7.0, 3.6],
            clip: 'double-take',
            expression: 'surprised',
          },
        ],
      },
    ],
    lines: [],
    doors: [],
    props: [],
    fridge: [],
    dressing: [],
    struck: CEILING_FIXTURES,
    camera: [
      /* Over the TV, down on the rug: the crumbs and the broom. */
      { t: 0, target: [4.3, 0.3, 2.75], azimuth: 200, pitch: 40, distance: 2.5 },
      { t: SWEEP_TO, target: [3.8, 0.25, 2.6], azimuth: 205, pitch: 42, distance: 2.2 },
      /* The sock, from the dining side. */
      {
        t: SWEEP_TO + 0.05,
        target: [5.15, 0.4, 2.7],
        azimuth: 40,
        pitch: 24,
        distance: 2.1,
        cut: true,
      },
      { t: PICK + 2.6, target: [5.1, 0.45, 2.7], azimuth: 46, pitch: 22, distance: 2.0 },
      /* Down by the socket, side on. */
      {
        t: PLUG - 0.6,
        target: [3.45, 0.4, 0.75],
        azimuth: 82,
        pitch: 14,
        distance: 2.2,
        cut: true,
      },
      { t: PLUG + 0.95, target: [3.45, 0.4, 0.75], azimuth: 86, pitch: 14, distance: 2.0 },
      /* And the telly comes on, from the sofa. */
      { t: PLUG + 1.0, target: [3.9, 0.6, 1.1], azimuth: 15, pitch: 14, distance: 2.6, cut: true },
      { t: PLUG + 2.8, target: [3.9, 0.6, 1.1], azimuth: 18, pitch: 14, distance: 2.5 },
      /* The fan, and the bills going. */
      { t: FAN - 0.7, target: [6.7, 0.6, 2.9], azimuth: 300, pitch: 26, distance: 3.2, cut: true },
      { t: LOOK_END, target: [6.7, 0.5, 3.3], azimuth: 296, pitch: 26, distance: 3.4 },
    ],
  },
  script: {
    player: 'billpayer',
    day: 5,
    minutes: [12 * 60, 12 * 60 + 20],
    purseMinor: 2_600,
    meters: { health: [80, 80], hunger: [60, 58], sanity: [55, 64] },
    rooms: [{ t: 0, name: 'Living room' }],
    closeUps: [{ from: 0, to: LOOK_END + 1 }],
    stick: [],
    taps: [],
    typing: [],
  },
  night: false,
  stage: {
    devices: [
      { at: PLUG + 1.2, objectId: 'socket-tv', setting: 1 },
      { at: FAN + 1.2, objectId: 'fan-standing', setting: 3 },
    ],
    sweeps: [{ patch: 'living', from: SWEEP_FROM, to: SWEEP_TO }],
    floor: { living: 90, kitchen: 30, hall: 10 },
    things: [{ kind: 'sock', at: SOCK_AT, turn: 0.6, until: PICK + 0.95 }],
  },
};
