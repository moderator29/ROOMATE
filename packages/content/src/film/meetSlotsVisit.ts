/**
 * Film 1's visits (founder follow-up 12): next door, and a friend across
 * town.
 *
 * - Next door: after the lamp goes, the Bill-Payer steps out onto the third
 *   floor landing and knocks, softly, at 3C. The Night Nurse opens, and
 *   they talk at the door; then a step inside her flat, which is nothing
 *   like 3B, where the joke is a sideboard of spare lamps.
 * - The friend: the Freeloader, left on the kerb when the car left, takes a
 *   cab to Tower Quay (`film1/sets/CabSet.tsx`), crosses Tern House's lobby
 *   to the lift, rides up (`film1/sets/LiftSet.tsx`), rings at 12A, and the
 *   Boss Lady takes him shopping.
 *
 * The talk at the doors is bubbles over their heads (`bubbles: true`), with
 * the voices under them and the mouths moving to the voices.
 */

import type { Blocking, DirectedLine, PlanPoint } from '../comedy/directed.js';
import type { ReelScript } from '../comedy/film.js';
import { DOOR_KNOCK_RAPS, KNOCK_REACH_DEFAULT_M, KNOCK_REACH_M } from '../clips/knock.js';
import type { MeetSlotTake, SlotStage } from './meetSlots.js';

const NO_STAGE: SlotStage = { devices: [], sweeps: [], floor: {}, things: [] };

function script(
  player: ReelScript['player'],
  minute: number,
  seconds: number,
  room: string,
  stick: ReelScript['stick'],
): ReelScript {
  return {
    player,
    day: 6,
    minutes: [minute, minute + Math.max(1, Math.round(seconds / 6))],
    purseMinor: 4_200,
    meters: { health: [80, 80], hunger: [52, 51], sanity: [40, 42] },
    rooms: [{ t: 0, name: room }],
    closeUps: [],
    stick,
    taps: [],
    typing: [],
  };
}

/** A bubble for a voiced line, held for the voice's length and a breath. */
function said(who: DirectedLine['who'], from: number, seconds: number, text: string): DirectedLine {
  return { who, from, to: Math.round((from + seconds + 0.35) * 100) / 100, text, tone: 'say' };
}

/* ------------------------------------------------------------ next door */

const DOOR_3B: PlanPoint = [12.6, 1.05];
/** At arm's length off 3C's leaf (its face is at 0.22), so his knuckles land on it. */
const AT_3C: PlanPoint = [10.95, 0.22 + (KNOCK_REACH_M.billpayer ?? KNOCK_REACH_DEFAULT_M)];
/** A step back and aside as the door opens, so the lens sees them both. */
const ASIDE_3C: PlanPoint = [11.4, 1.55];
const IN_3C: PlanPoint = [10.9, 0.72];
/** Behind 3C's door, out of every lens until it opens. */
const BEHIND_3C: PlanPoint = [10.9, -0.9];
const KNOCK = 2.5;
const OPENS = 4.0;
const NEXT_END = 10.6;

export const MEET_NEXTDOOR: MeetSlotTake = {
  id: 'nextdoor',
  interior: 'number-14-third',
  bubbles: true,
  scene: {
    id: 'meet-nextdoor',
    title: 'Meet the Roommates: next door for a lamp',
    scenarios: [],
    seconds: NEXT_END,
    hour: 12.5,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          { from: 0, to: 0.5, at: DOOR_3B, facing: 0 },
          { from: 0.5, to: KNOCK, path: [DOOR_3B, [12.1, 1.7], AT_3C] },
          /* Facing 3C: four soft raps with the knuckles, then he waits square to it. */
          {
            from: KNOCK,
            to: OPENS,
            at: AT_3C,
            facing: 180,
            clip: 'door-knock',
            expression: 'suspicious',
          },
          { from: OPENS, to: 4.6, path: [AT_3C, ASIDE_3C] },
          {
            from: 4.6,
            to: 8.0,
            at: ASIDE_3C,
            look: 'nurse',
            clip: 'talk',
            expression: 'embarrassed',
          },
          {
            from: 8.0,
            to: 9.7,
            at: ASIDE_3C,
            look: 'nurse',
            clip: 'laugh',
            expression: 'laughing',
          },
          {
            from: 9.7,
            to: NEXT_END,
            path: [ASIDE_3C, [10.9, 1.1]],
          },
        ],
      },
      {
        id: 'nurse',
        blocking: [
          { from: 0, to: 4.15, at: BEHIND_3C, facing: 0 },
          {
            from: 4.15,
            to: 5.2,
            at: IN_3C,
            look: 'billpayer',
            clip: 'double-take',
            expression: 'gasp',
          },
          {
            from: 5.2,
            to: 8.0,
            at: IN_3C,
            look: 'billpayer',
            clip: 'pose-arms-folded',
            expression: 'side-eye',
          },
          {
            from: 8.0,
            to: 9.6,
            at: IN_3C,
            look: 'billpayer',
            clip: 'laugh',
            expression: 'laughing',
          },
          { from: 9.6, to: NEXT_END, path: [IN_3C, BEHIND_3C] },
        ],
      },
    ],
    lines: [
      said('billpayer', 4.7, 3.24, 'Hi. Sorry. Could we borrow a lamp?'),
      said('nurse', 8.1, 1.84, 'Again? Come in, then.'),
    ],
    doors: [
      { objectId: 'door-3b', opens: 0, shuts: 1.6 },
      { objectId: 'door-3c', opens: OPENS, shuts: 99 },
    ],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* The landing from the south-east: out of 3B, across, the knock. */
      { t: 0, target: [11.8, 0.7, 1.7], azimuth: 28, pitch: 22, distance: 4.6 },
      { t: 4.15, target: [11.2, 0.7, 1.4], azimuth: 34, pitch: 20, distance: 3.9 },
      /* At her door, side on: the two of them and the door open between. */
      { t: 4.2, target: [11.15, 0.9, 1.15], azimuth: -18, pitch: 10, distance: 3.5, cut: true },
      { t: NEXT_END, target: [11.15, 0.9, 1.12], azimuth: -14, pitch: 10, distance: 3.15 },
    ],
  },
  script: script('billpayer', 12 * 60 + 30, NEXT_END, 'Third floor', [{ from: 0.5, to: KNOCK }]),
  night: false,
  stage: NO_STAGE,
  voices: [
    { id: 'F1-51', who: 'billpayer', at: 4.7 },
    { id: 'F1-52', who: 'nurse', at: 8.1 },
  ],
  sounds: [
    { at: 0, sound: 'door-open' },
    { at: 1.7, sound: 'door-close' },
    /* The recording is all four raps of `door-knock`: once, on the first, soft under the room. */
    { at: KNOCK + DOOR_KNOCK_RAPS.soundAt, sound: 'knock', gain: 0.22 },
    { at: OPENS - 0.25, sound: 'door-unlock', gain: 0.4 },
    { at: OPENS, sound: 'door-open', gain: 0.5 },
  ],
  title: { at: 0.6, place: 'Next door', detail: 'Number 14 · Flat 3C' },
};

/* ------------------------------------------------------------ inside 3C */

const IN_DOOR: PlanPoint = [4.9, 4.6];
const NURSE_LAMPS: PlanPoint = [0.95, 4.2];
const BILL_LAMPS: PlanPoint = [2.0, 3.85];
const FLAT_END = 9.0;

export const MEET_NURSEFLAT: MeetSlotTake = {
  id: 'nurseflat',
  interior: 'flat-3c',
  bubbles: true,
  scene: {
    id: 'meet-nurseflat',
    title: 'Meet the Roommates: the lamp shelf in 3C',
    scenarios: [],
    seconds: FLAT_END,
    hour: 12.55,
    cast: [
      {
        id: 'nurse',
        blocking: [
          { from: 0, to: 2.4, path: [[4.6, 4.2], [2.6, 4.25], NURSE_LAMPS] },
          {
            from: 2.4,
            to: 3.0,
            at: NURSE_LAMPS,
            facing: 270,
            clip: 'look-around',
            expression: 'happy',
          },
          {
            from: 3.0,
            to: 6.3,
            at: NURSE_LAMPS,
            look: 'billpayer',
            clip: 'talk',
            expression: 'smug',
          },
          {
            from: 6.3,
            to: FLAT_END,
            at: NURSE_LAMPS,
            look: 'billpayer',
            clip: 'laugh',
            expression: 'laughing',
          },
        ],
      },
      {
        id: 'billpayer',
        blocking: [
          { from: 0, to: 0.4, at: IN_DOOR, facing: 180 },
          { from: 0.4, to: 2.8, path: [IN_DOOR, [3.4, 4.3], BILL_LAMPS] },
          {
            from: 2.8,
            to: 4.2,
            at: BILL_LAMPS,
            look: [0.24, 4.3],
            clip: 'double-take',
            expression: 'gasp',
          },
          {
            from: 4.2,
            to: 6.2,
            at: BILL_LAMPS,
            look: 'nurse',
            clip: 'listen',
            expression: 'embarrassed',
          },
          { from: 6.2, to: 7.9, at: BILL_LAMPS, look: 'nurse', clip: 'talk', expression: 'happy' },
          {
            from: 7.9,
            to: FLAT_END,
            at: BILL_LAMPS,
            look: 'nurse',
            clip: 'pose-nod',
            expression: 'happy',
          },
        ],
      },
    ],
    lines: [
      said('nurse', 3.1, 3.03, 'I keep spares now. Just for you.'),
      said('billpayer', 6.3, 1.52, 'You are the best neighbour.'),
    ],
    doors: [{ objectId: 'door-front', opens: -1, shuts: 2.0 }],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* In from the hall: her room, warm lamps at noon, the curtains drawn. */
      { t: 0, target: [2.8, 0.8, 3.0], azimuth: 38, pitch: 24, distance: 4.6 },
      { t: 4.15, target: [2.2, 0.8, 3.4], azimuth: 44, pitch: 20, distance: 3.9 },
      /* The sideboard: a row of spare lamps, and the two of them by it. */
      { t: 4.2, target: [1.5, 0.9, 3.9], azimuth: 28, pitch: 9, distance: 3.0, cut: true },
      { t: FLAT_END, target: [1.5, 0.9, 3.95], azimuth: 32, pitch: 9, distance: 2.75 },
    ],
  },
  script: script('billpayer', 12 * 60 + 31, FLAT_END, 'Flat 3C', [{ from: 0.4, to: 2.8 }]),
  night: false,
  stage: NO_STAGE,
  voices: [
    { id: 'F1-53', who: 'nurse', at: 3.1 },
    { id: 'F1-54', who: 'billpayer', at: 6.3 },
  ],
  sounds: [{ at: 2.0, sound: 'door-close', gain: 0.45 }],
};

/* ------------------------------------------------------------ Tern House lobby */

const LOBBY_END = 7.6;
const CALL_AT: PlanPoint = [3.2, 0.95];

export const MEET_LOBBY: MeetSlotTake = {
  id: 'lobby',
  interior: 'tern-lobby',
  scene: {
    id: 'meet-lobby',
    title: 'Meet the Roommates: Tern House',
    scenarios: [],
    seconds: LOBBY_END,
    hour: 11.0,
    cast: [
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: 4.6,
            path: [
              [7.4, 8.4],
              [4.8, 5.0],
              [4.8, 2.7],
            ],
          },
          { from: 4.6, to: 5.8, path: [[4.8, 2.7], CALL_AT] },
          {
            from: 5.8,
            to: 6.9,
            at: CALL_AT,
            facing: 180,
            clip: 'press-button',
            expression: 'smug',
          },
          {
            from: 6.9,
            to: LOBBY_END,
            at: CALL_AT,
            facing: 180,
            clip: 'look-around',
            expression: 'happy',
          },
        ],
      },
    ],
    lines: [],
    doors: [],
    props: [],
    fridge: [],
    dressing: [],
    /* The desk's figure is a prop, not one of our raccoons: the desk stands empty at lunch. */
    struck: ['concierge'],
    camera: [
      { t: 0, target: [6.0, 0.8, 5.6], azimuth: 30, pitch: 28, distance: 6.4 },
      { t: 3.75, target: [4.9, 0.8, 4.0], azimuth: 26, pitch: 32, distance: 5.4 },
      /* At the lifts: the call, the wait. */
      { t: 3.8, target: [3.6, 0.9, 1.2], azimuth: 40, pitch: 10, distance: 3.0, cut: true },
      { t: LOBBY_END, target: [3.4, 0.9, 1.1], azimuth: 44, pitch: 10, distance: 2.6 },
    ],
  },
  script: script('freeloader', 10 * 60 + 52, LOBBY_END, 'Tern House lobby', [{ from: 0, to: 5.8 }]),
  night: false,
  stage: NO_STAGE,
  voices: [],
  sounds: [
    { at: 6.05, sound: 'lift-ding', gain: 0.45 },
    { at: 6.9, sound: 'lift-door-open', gain: 0.5 },
  ],
  title: { at: 0.6, place: 'Tern House', detail: 'Tower Quay · 10:52' },
};

/* ------------------------------------------------------------ the twelfth floor */

const OUT_OF_LIFT: PlanPoint = [1.5, 1.2];
const AT_12A: PlanPoint = [6.0, 1.3];
const ASIDE_12A: PlanPoint = [6.45, 1.45];
/** In for the hug. */
const HUG_12A: PlanPoint = [6.25, 1.2];
const IN_12A: PlanPoint = [6.0, 0.7];
const BEHIND_12A: PlanPoint = [6.0, -0.9];
const BELL = 3.6;
const OPENS_12A = 5.4;
const FRIEND_END = 13.6;

const FRIEND_FREELOADER: readonly Blocking[] = [
  { from: 0, to: BELL, path: [OUT_OF_LIFT, [3.6, 1.75], AT_12A] },
  { from: BELL, to: 4.5, at: AT_12A, facing: 180, clip: 'press-button', expression: 'smug' },
  { from: 4.5, to: OPENS_12A, at: AT_12A, facing: 180, clip: 'look-around', expression: 'cheeky' },
  { from: OPENS_12A, to: OPENS_12A + 0.5, path: [AT_12A, ASIDE_12A] },
  {
    from: OPENS_12A + 0.5,
    to: 7.9,
    at: ASIDE_12A,
    look: 'bosslady',
    clip: 'talk',
    expression: 'sulking',
  },
  { from: 7.9, to: 11.3, at: ASIDE_12A, look: 'bosslady', clip: 'listen', expression: 'surprised' },
  { from: 11.3, to: 12.2, at: ASIDE_12A, look: 'bosslady', clip: 'cheer', expression: 'happy' },
  { from: 12.2, to: 12.6, path: [ASIDE_12A, HUG_12A] },
  { from: 12.6, to: 13.2, at: HUG_12A, look: 'bosslady', clip: 'hug', expression: 'happy' },
  {
    from: 13.2,
    to: FRIEND_END,
    at: HUG_12A,
    look: 'bosslady',
    clip: 'laugh',
    expression: 'laughing',
  },
];

const FRIEND_BOSSLADY: readonly Blocking[] = [
  { from: 0, to: OPENS_12A + 0.15, at: BEHIND_12A, facing: 0 },
  {
    from: OPENS_12A + 0.15,
    to: 7.9,
    at: IN_12A,
    look: 'freeloader',
    clip: 'hands-hips',
    expression: 'surprised',
  },
  { from: 7.9, to: 9.3, at: IN_12A, look: 'freeloader', clip: 'eye-roll', expression: 'side-eye' },
  { from: 9.3, to: 11.3, at: IN_12A, look: 'freeloader', clip: 'laugh', expression: 'laughing' },
  { from: 11.3, to: 12.4, at: IN_12A, look: 'freeloader', clip: 'laugh', expression: 'laughing' },
  { from: 12.4, to: 13.2, at: IN_12A, look: 'freeloader', clip: 'hug', expression: 'happy' },
  {
    from: 13.2,
    to: FRIEND_END,
    at: IN_12A,
    look: 'freeloader',
    clip: 'laugh',
    expression: 'laughing',
  },
];

export const MEET_FRIEND: MeetSlotTake = {
  id: 'friend',
  interior: 'tern-landing-12',
  bubbles: true,
  scene: {
    id: 'meet-friend',
    title: 'Meet the Roommates: the bell at 12A',
    scenarios: [],
    seconds: FRIEND_END,
    hour: 11.0,
    cast: [
      { id: 'freeloader', blocking: FRIEND_FREELOADER },
      { id: 'bosslady', blocking: FRIEND_BOSSLADY },
    ],
    lines: [
      said('freeloader', 6.0, 1.73, 'They left without me.'),
      said('bosslady', 7.95, 3.28, 'Of course they did. Shoes on. We are shopping.'),
      said('freeloader', 11.35, 1.77, 'Best. Friend.'),
    ],
    doors: [{ objectId: 'door-12a', opens: OPENS_12A, shuts: 99 }],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* Out of the lift and along the corridor to 12A: the bell. */
      { t: 0, target: [3.4, 0.75, 1.7], azimuth: 24, pitch: 18, distance: 5.0 },
      { t: 5.75, target: [5.2, 0.75, 1.5], azimuth: 30, pitch: 16, distance: 4.2 },
      /* At her door, side on, the two of them. */
      { t: 5.8, target: [6.25, 0.9, 1.05], azimuth: -18, pitch: 10, distance: 3.5, cut: true },
      { t: FRIEND_END, target: [6.25, 0.9, 1.02], azimuth: -14, pitch: 10, distance: 3.15 },
    ],
  },
  script: script('freeloader', 10 * 60 + 54, FRIEND_END, 'Twelfth floor', [{ from: 0, to: BELL }]),
  night: false,
  stage: NO_STAGE,
  voices: [
    { id: 'F1-56', who: 'freeloader', at: 6.0 },
    { id: 'F1-57', who: 'bosslady', at: 7.95 },
    { id: 'F1-58', who: 'freeloader', at: 11.35 },
  ],
  sounds: [
    { at: 0.1, sound: 'lift-door-close', gain: 0.4 },
    { at: BELL + 0.3, sound: 'doorbell', gain: 0.45 },
    { at: OPENS_12A - 0.2, sound: 'door-unlock', gain: 0.4 },
    { at: OPENS_12A, sound: 'door-open', gain: 0.5 },
  ],
  title: { at: 0.6, place: 'Twelfth floor', detail: 'Tern House · Studio 12A' },
};

/* ------------------------------------------------------------ inside 12A */

const STUDIO_END = 7.2;

export const MEET_STUDIO: MeetSlotTake = {
  id: 'studio',
  interior: 'tern-12a',
  scene: {
    id: 'meet-studio',
    title: 'Meet the Roommates: shoes on at 12A',
    scenarios: [],
    seconds: STUDIO_END,
    hour: 11.05,
    cast: [
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: 3.8,
            path: [
              [6.6, 5.5],
              [5.6, 3.3],
              [3.5, 3.3],
              [3.5, 4.4],
            ],
          },
          {
            from: 3.8,
            to: STUDIO_END,
            at: [3.5, 4.4],
            rest: 'sofa',
            seat: 0,
            expression: 'happy',
          },
        ],
      },
      {
        id: 'bosslady',
        blocking: [
          {
            from: 0,
            to: 1.6,
            path: [
              [6.3, 4.4],
              [6.9, 4.4],
            ],
          },
          {
            from: 1.6,
            to: 3.4,
            at: [6.9, 4.4],
            look: 'freeloader',
            clip: 'eye-roll',
            expression: 'side-eye',
          },
          {
            from: 3.4,
            to: 5.2,
            at: [6.9, 4.4],
            look: 'freeloader',
            clip: 'hands-hips',
            expression: 'smug',
          },
          {
            from: 5.2,
            to: STUDIO_END,
            at: [6.9, 4.4],
            look: 'freeloader',
            clip: 'wave',
            expression: 'happy',
          },
        ],
      },
    ],
    lines: [],
    doors: [{ objectId: 'door-front', opens: -1, shuts: 1.2 }],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* Her studio: the light off the river, the balcony, him on her sofa already. */
      { t: 0, target: [5.2, 0.8, 4.0], azimuth: 14, pitch: 20, distance: 5.4 },
      { t: STUDIO_END, target: [5.1, 0.8, 4.2], azimuth: 18, pitch: 17, distance: 4.9 },
    ],
  },
  script: script('freeloader', 10 * 60 + 55, STUDIO_END, 'Studio 12A', [{ from: 0, to: 3.8 }]),
  night: false,
  stage: NO_STAGE,
  voices: [],
  sounds: [{ at: 1.2, sound: 'door-close', gain: 0.45 }],
};
