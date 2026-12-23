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
import { sweepBeats } from './sweepBlocking.js';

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
  /** Under the take's usual 0.6, for a sound that must stay soft (a knock, a bell). */
  readonly gain?: number;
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
export type TakeInterior =
  | 'flat-3b'
  | 'number-14-third'
  | 'flat-3c'
  | 'tern-lobby'
  | 'tern-landing-12'
  | 'tern-12a'
  | 'market-row';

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
  /** The talk is bubbles over their heads (a doorstep chat), in place of captions. */
  readonly bubbles?: true;
}

/* ------------------------------------------------------------ chores look */

/*
 * The look reel: one raccoon does the flat's new physical chores back to
 * back, so the look can be signed off before the takes use them. Not a
 * slot of the film.
 */

const SOCK_AT: PlanPoint = [5.3, 3.12];
const PICK_MARK: PlanPoint = [5.3, 2.72];
const SOCKET_AT: PlanPoint = [4.38, 0.62];
const FAN_AT: PlanPoint = [7.2, 1.65];
const FAN_SEES: PlanPoint = [6.6, 1.75];

const SWEEP_FROM = 0;
const SWEEP_TO = 8.0;
/** The strokes end and the dustpan starts here (`FLOOR_DIRT.sweepShare`). */
const PAN_AT = SWEEP_FROM + (SWEEP_TO - SWEEP_FROM) * FLOOR_DIRT.sweepShare;
const SWEEP = sweepBeats('living', SWEEP_FROM, SWEEP_TO, 'neutral');
const PICK = 9.4;
const PLUG = 15.2;
const FAN = 21.4;
const LOOK_END = 27.0;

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
          ...SWEEP.beats,
          { from: SWEEP_TO, to: PICK, path: [SWEEP.end, PICK_MARK] },
          {
            from: PICK,
            to: PICK + 2.4,
            at: PICK_MARK,
            look: SOCK_AT,
            clip: 'pick-up',
            held: 'sock',
            expression: 'side-eye',
          },
          {
            from: PICK + 2.4,
            to: PLUG - 0.4,
            path: [PICK_MARK, [5.25, 1.75], [5.25, 0.62], SOCKET_AT],
          },
          {
            from: PLUG - 0.4,
            to: PLUG + 2.6,
            at: SOCKET_AT,
            facing: 165,
            clip: 'plug-in',
            expression: 'neutral',
          },
          { from: PLUG + 2.6, to: FAN - 0.6, path: [SOCKET_AT, [5.25, 0.62], [6.0, 1.3], FAN_AT] },
          {
            from: FAN - 0.6,
            to: FAN + 1.3,
            at: FAN_AT,
            facing: 0,
            clip: 'plug-in',
            expression: 'neutral',
          },
          /* A step back out from behind the fan, to see what it has done. */
          { from: FAN + 1.3, to: FAN + 1.9, path: [FAN_AT, FAN_SEES] },
          {
            from: FAN + 1.9,
            to: LOOK_END,
            at: FAN_SEES,
            look: [6.5, 4.5],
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
    /* He crosses to the socket where the pouf stands. */
    struck: [...CEILING_FIXTURES, 'pouf-blue-living'],
    camera: [
      /* Hip height, three-quarter on: he sweeps towards us, the crumbs coming with the broom. */
      { t: 0, target: [3.7, 0.4, 1.76], azimuth: 102, pitch: 11, distance: 3.1 },
      { t: PAN_AT - 0.6, target: [5.2, 0.35, 1.76], azimuth: 108, pitch: 13, distance: 2.3 },
      /* The pile into the pan. */
      {
        t: PAN_AT - 0.1,
        target: [5.7, 0.22, 1.8],
        azimuth: 132,
        pitch: 26,
        distance: 1.7,
        cut: true,
      },
      { t: SWEEP_TO, target: [5.7, 0.22, 1.8], azimuth: 136, pitch: 26, distance: 1.6 },
      /* The sock, side on and low, down the gap past the coffee table: head, paw and sock in shot. */
      {
        t: SWEEP_TO + 0.05,
        target: [5.3, 0.45, 2.98],
        azimuth: 268,
        pitch: 10,
        distance: 2.2,
        cut: true,
      },
      { t: PICK + 2.6, target: [5.3, 0.5, 2.98], azimuth: 270, pitch: 10, distance: 2.1 },
      /*
       * Low, past the end of the TV stand: the plug, the paw, the socket and its
       * lead. The eye stays 2 m off the wall, so the wall is not cut away.
       */
      {
        t: PLUG - 0.6,
        target: [4.55, 0.32, 0.35],
        azimuth: 40,
        pitch: 12,
        distance: 2.35,
        cut: true,
      },
      { t: PLUG + 0.95, target: [4.55, 0.3, 0.35], azimuth: 38, pitch: 12, distance: 2.3 },
      /* And the telly comes on, from the sofa. */
      { t: PLUG + 1.0, target: [3.9, 0.6, 1.1], azimuth: 15, pitch: 14, distance: 2.6, cut: true },
      { t: PLUG + 2.8, target: [3.9, 0.6, 1.1], azimuth: 18, pitch: 14, distance: 2.5 },
      /* From the dining end, low: his face, the fan's face, and the bills coming at us. */
      {
        t: FAN - 0.7,
        target: [6.65, 0.85, 2.3],
        azimuth: 356,
        pitch: 21,
        distance: 2.3,
        cut: true,
      },
      { t: LOOK_END, target: [6.6, 0.85, 2.3], azimuth: 358, pitch: 21, distance: 2.2 },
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

/**
 * The words of the lines the slot takes voice (F1-40 to F1-50), for their
 * captions. The voiced script is `tools/voiceover/film1.ts`; these must
 * read the same, word for word.
 */
export const MEET_SLOT_WORDS: Readonly<Record<string, string>> = {
  'F1-40': 'Whose sock is this? Why is it warm?',
  'F1-41': 'It is noon. Why is there pizza in your bed?',
  'F1-42': 'Five more minutes. Or days.',
  'F1-43': 'Laundry day is leg day!',
  'F1-44': 'That was the lamp.',
  'F1-45': 'Landlord! Everybody hide!',
  'F1-46': 'In my defence, the tail has a mind of its own.',
  'F1-47': 'Right. New lamp. Then rent. Mostly lamp.',
  'F1-48': 'Is it raining or snowing?',
  'F1-49': 'Yes.',
  'F1-50': 'I meant to do that.',
  'F1-51': 'Hi. Sorry. Could we borrow a lamp?',
  'F1-52': 'Again? Come in, then.',
  'F1-53': 'I keep spares now. Just for you.',
  'F1-54': 'You are the best neighbour.',
  'F1-56': 'They left without me.',
  'F1-57': 'Of course they did. Shoes on. We are shopping.',
  'F1-58': 'Best. Friend.',
};
