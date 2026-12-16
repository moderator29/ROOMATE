/**
 * Film 1's slot takes out of the flat:
 *
 * - Stairwell: down past the neighbours on the third-floor landing of
 *   Number 14. The caretaker sweeps the runner (the same broom the flat
 *   sweeps with), the Night Nurse at 3C sees who goes by, and the
 *   Freeloader is still eating.
 * - Roof: Flat 3B's terrace at dusk in the sleet, the beauty beat: the four
 *   of them at the rail, the city going on behind them.
 */

import type { Blocking, PlanPoint } from '../comedy/directed.js';
import type { MeetSlotTake } from './meetSlots.js';

/* ------------------------------------------------------------ stairwell */

const DOOR_3B: PlanPoint = [12.6, 1.05];
const STAIR_HEAD: PlanPoint = [4.75, 3.3];
const NURSE_AT: PlanPoint = [10.9, 1.25];
const SWEEPER_AT: PlanPoint = [8.2, 4.35];
const STAIR_END = 16.0;

/** A walk from 3B's door to the head of the stair, through `via`, starting at `from`. */
function downTheLanding(from: number, via: number, seconds = 7.2): Blocking {
  return {
    from,
    to: from + seconds,
    path: [DOOR_3B, [12.4, 2.6], [9.6, via], [6.4, via], STAIR_HEAD],
  };
}

const STAIR_BOSS: readonly Blocking[] = [
  { from: 0, to: 0.6, at: DOOR_3B, facing: 0 },
  downTheLanding(0.6, 3.0),
  { from: 7.8, to: STAIR_END, at: STAIR_HEAD, look: 'gymbro', clip: 'hands-hips', expression: 'frustrated' },
];

const STAIR_BILL: readonly Blocking[] = [
  { from: 0, to: 1.4, at: DOOR_3B, facing: 0 },
  downTheLanding(1.4, 2.6),
  { from: 8.6, to: STAIR_END, at: [5.1, 2.7], look: 'gymbro', clip: 'eye-roll', expression: 'frustrated' },
];

const STAIR_GYM: readonly Blocking[] = [
  { from: 0, to: 2.2, at: DOOR_3B, facing: 0 },
  { from: 2.2, to: 5.4, path: [DOOR_3B, [12.0, 2.7], [11.2, 2.2]] },
  { from: 5.4, to: 8.6, at: [11.2, 2.2], look: 'nurse', clip: 'pose-flex', expression: 'smug' },
  { from: 8.6, to: 9.4, path: [[11.2, 2.2], [9.0, 3.6]] },
  { from: 9.4, to: 12.4, at: [9.0, 3.6], look: 'caretaker', clip: 'broom-guitar', expression: 'happy' },
  { from: 12.4, to: STAIR_END, path: [[9.0, 3.6], [6.4, 3.4], [5.3, 3.7]] },
];

const STAIR_FREELOADER: readonly Blocking[] = [
  { from: 0, to: 3.0, at: DOOR_3B, facing: 0, action: 'eat', expression: 'happy', sauce: 0.7 },
  downTheLanding(3.0, 3.9, 8.4),
  { from: 11.4, to: STAIR_END, at: [5.4, 4.2], look: 'gymbro', action: 'eat', expression: 'happy', sauce: 0.7 },
];

const STAIR_NURSE: readonly Blocking[] = [
  { from: 0, to: 5.4, at: NURSE_AT, look: 'boss', clip: 'pose-arms-folded', expression: 'side-eye' },
  { from: 5.4, to: 8.6, at: NURSE_AT, look: 'gymbro', clip: 'eye-roll', expression: 'frustrated' },
  { from: 8.6, to: STAIR_END, at: NURSE_AT, look: 'freeloader', clip: 'pose-arms-folded', expression: 'side-eye' },
];

const STAIR_CARETAKER: readonly Blocking[] = [
  { from: 0, to: 9.4, at: SWEEPER_AT, facing: 250, clip: 'sweep', expression: 'neutral' },
  { from: 9.4, to: 12.4, at: SWEEPER_AT, look: 'gymbro', clip: 'listen', expression: 'neutral' },
  { from: 12.4, to: STAIR_END, at: SWEEPER_AT, facing: 250, clip: 'sweep', expression: 'neutral' },
];

export const MEET_STAIRWELL: MeetSlotTake = {
  id: 'stairwell',
  interior: 'number-14-third',
  scene: {
    id: 'meet-stairwell',
    title: 'Meet the Roommates: down past the neighbours',
    scenarios: [],
    seconds: STAIR_END,
    hour: 12.4,
    cast: [
      { id: 'boss', blocking: STAIR_BOSS },
      { id: 'billpayer', blocking: STAIR_BILL },
      { id: 'gymbro', blocking: STAIR_GYM },
      { id: 'freeloader', blocking: STAIR_FREELOADER },
      { id: 'nurse', blocking: STAIR_NURSE },
      { id: 'caretaker', blocking: STAIR_CARETAKER },
    ],
    lines: [],
    doors: [{ objectId: 'door-3b', opens: 0, shuts: 4.6 }],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* The landing from the south-east, as the game sees it. */
      { t: 0, target: [11.0, 0.7, 2.4], azimuth: 25, pitch: 26, distance: 5.4 },
      { t: 5.3, target: [10.4, 0.7, 2.6], azimuth: 30, pitch: 26, distance: 5.0 },
      /* The flex, and the look it gets. */
      { t: 5.4, target: [11.05, 0.85, 1.75], azimuth: 60, pitch: 8, distance: 2.3, cut: true },
      { t: 9.35, target: [11.05, 0.85, 1.75], azimuth: 64, pitch: 8, distance: 2.1 },
      /* The caretaker's broom, borrowed for one song. */
      { t: 9.4, target: [8.6, 0.75, 3.95], azimuth: 20, pitch: 12, distance: 2.6, cut: true },
      { t: 12.35, target: [8.6, 0.75, 3.95], azimuth: 24, pitch: 12, distance: 2.4 },
      /* And down. */
      { t: 12.4, target: [6.2, 0.7, 3.4], azimuth: 40, pitch: 24, distance: 4.6, cut: true },
      { t: STAIR_END, target: [5.6, 0.7, 3.4], azimuth: 44, pitch: 24, distance: 4.4 },
    ],
  },
  script: {
    player: 'billpayer',
    day: 6,
    minutes: [12 * 60 + 24, 12 * 60 + 26],
    purseMinor: 4_200,
    meters: { health: [80, 80], hunger: [54, 53], sanity: [38, 40] },
    rooms: [{ t: 0, name: 'Third floor' }],
    closeUps: [{ from: 5.4, to: 12.4 }],
    stick: [{ from: 1.4, to: 8.6 }],
    taps: [],
    typing: [],
  },
  night: false,
  stage: { devices: [], sweeps: [], floor: {}, things: [] },
  voices: [],
  sounds: [
    { at: 0, sound: 'door-open' },
    { at: 4.6, sound: 'door-close' },
    { at: 5.6, sound: 'neighbour-talk' },
  ],
  title: { at: 0.6, place: 'Stairwell', detail: 'Number 14 · Third floor' },
};

/* ------------------------------------------------------------ roof */

const ROOF_END = 12.0;
const RAIL_Z = 0.62;

const AT_RAIL = (x: number, clip: Blocking['clip'], expression: Blocking['expression']): Blocking => ({
  from: 0,
  to: ROOF_END,
  at: [x, RAIL_Z],
  facing: 180,
  ...(clip === undefined ? {} : { clip }),
  ...(expression === undefined ? {} : { expression }),
});

export const MEET_ROOF: MeetSlotTake = {
  id: 'roof',
  interior: 'flat-3b',
  weather: 'sleet',
  scene: {
    id: 'meet-roof',
    title: 'Meet the Roommates: the roof at dusk',
    scenarios: [],
    seconds: ROOF_END,
    hour: 17.1,
    cast: [
      { id: 'boss', blocking: [AT_RAIL(15.95, 'pose-arms-folded', 'happy')] },
      { id: 'billpayer', blocking: [AT_RAIL(16.5, undefined, 'happy')] },
      { id: 'gymbro', blocking: [AT_RAIL(17.05, 'shiver', 'neutral')] },
      {
        id: 'freeloader',
        blocking: [
          { from: 0, to: ROOF_END, at: [16.5, 3.85], rest: 'sofa-terrace', seat: 0, action: 'eat', expression: 'happy', sauce: 0.7 },
        ],
      },
    ],
    lines: [],
    doors: [],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* Behind them: the rail, the city, the sleet in the lamps. */
      { t: 0, target: [16.5, 1.2, -1.5], azimuth: 0, pitch: 6, distance: 4.6 },
      { t: 6.0, target: [16.5, 1.2, -1.5], azimuth: 8, pitch: 6, distance: 4.0 },
      /* Round in front: their faces in the last of the light. */
      { t: 6.05, target: [16.5, 0.85, RAIL_Z], azimuth: 165, pitch: 6, distance: 2.6, cut: true },
      { t: ROOF_END, target: [16.5, 0.85, RAIL_Z], azimuth: 190, pitch: 8, distance: 2.4 },
    ],
  },
  script: {
    player: 'billpayer',
    day: 6,
    minutes: [17 * 60 + 6, 17 * 60 + 8],
    purseMinor: 4_200,
    meters: { health: [78, 78], hunger: [50, 52], sanity: [44, 60] },
    rooms: [{ t: 0, name: 'Roof terrace' }],
    closeUps: [{ from: 0, to: ROOF_END + 1 }],
    stick: [],
    taps: [],
    typing: [],
  },
  night: true,
  stage: { devices: [], sweeps: [], floor: {}, things: [] },
  voices: [],
  sounds: [{ at: 0, sound: 'tone-snow-hush' }],
};
