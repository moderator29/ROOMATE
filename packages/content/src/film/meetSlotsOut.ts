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
/** Where the two behind the Boss wait: each a body's width clear of the next. */
const BILL_WAITS: PlanPoint = [5.35, 2.4];
const FREELOADER_WAITS: PlanPoint = [5.45, 4.25];
const STAIR_END = 16.0;

/** A walk from 3B's door to his own place at the head of the stair, through `via`, starting at `from`. */
function downTheLanding(from: number, via: number, end: PlanPoint, seconds = 7.2): Blocking {
  return {
    from,
    to: from + seconds,
    path: [DOOR_3B, [12.4, 2.6], [9.6, via], [6.4, via], end],
  };
}

const STAIR_BOSS: readonly Blocking[] = [
  { from: 0, to: 0.6, at: DOOR_3B, facing: 0 },
  downTheLanding(0.6, 3.0, STAIR_HEAD),
  {
    from: 7.8,
    to: STAIR_END,
    at: STAIR_HEAD,
    look: 'gymbro',
    clip: 'hands-hips',
    expression: 'frustrated',
  },
];

const STAIR_BILL: readonly Blocking[] = [
  { from: 0, to: 1.4, at: DOOR_3B, facing: 0 },
  downTheLanding(1.4, 2.6, BILL_WAITS),
  {
    from: 8.6,
    to: STAIR_END,
    at: BILL_WAITS,
    look: 'gymbro',
    clip: 'eye-roll',
    expression: 'frustrated',
  },
];

/** A step along the wall from the door, not on the same mat as the other two. */
const GYM_WAITS: PlanPoint = [DOOR_3B[0] - 0.7, DOOR_3B[1]];

const STAIR_GYM: readonly Blocking[] = [
  { from: 0, to: 2.2, at: GYM_WAITS, facing: 0 },
  { from: 2.2, to: 5.4, path: [GYM_WAITS, [12.0, 2.7], [11.2, 2.2]] },
  { from: 5.4, to: 8.6, at: [11.2, 2.2], look: 'nurse', clip: 'pose-flex', expression: 'smug' },
  {
    from: 8.6,
    to: 9.4,
    path: [
      [11.2, 2.2],
      [9.0, 3.6],
    ],
  },
  {
    from: 9.4,
    to: 12.4,
    at: [9.0, 3.6],
    look: 'caretaker',
    clip: 'broom-guitar',
    expression: 'happy',
  },
  {
    from: 12.4,
    to: STAIR_END,
    path: [
      [9.0, 3.6],
      [6.7, 3.3],
    ],
  },
];

const STAIR_FREELOADER: readonly Blocking[] = [
  { from: 0, to: 3.0, at: DOOR_3B, facing: 0, action: 'eat', expression: 'happy', sauce: 0.7 },
  downTheLanding(3.0, 3.9, FREELOADER_WAITS, 8.4),
  {
    from: 11.4,
    to: STAIR_END,
    at: FREELOADER_WAITS,
    look: 'gymbro',
    action: 'eat',
    expression: 'happy',
    sauce: 0.7,
  },
];

const STAIR_NURSE: readonly Blocking[] = [
  {
    from: 0,
    to: 5.4,
    at: NURSE_AT,
    look: 'boss',
    clip: 'pose-arms-folded',
    expression: 'side-eye',
  },
  { from: 5.4, to: 8.6, at: NURSE_AT, look: 'gymbro', clip: 'eye-roll', expression: 'frustrated' },
  {
    from: 8.6,
    to: STAIR_END,
    at: NURSE_AT,
    look: 'freeloader',
    clip: 'pose-arms-folded',
    expression: 'side-eye',
  },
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

const AT_RAIL = (
  x: number,
  clip: Blocking['clip'],
  expression: Blocking['expression'],
): Blocking => ({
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
      { id: 'boss', blocking: [AT_RAIL(15.75, 'pose-arms-folded', 'happy')] },
      { id: 'billpayer', blocking: [AT_RAIL(16.5, undefined, 'happy')] },
      { id: 'gymbro', blocking: [AT_RAIL(17.25, 'shiver', 'neutral')] },
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: ROOF_END,
            at: [16.5, 3.85],
            rest: 'sofa-terrace',
            seat: 0,
            action: 'eat',
            expression: 'happy',
            sauce: 0.7,
          },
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
      { t: 6.0, target: [16.5, 1.2, -1.5], azimuth: -5, pitch: 6, distance: 4.0 },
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

/* ------------------------------------------------------------ street */

/*
 * Market Row in the sleet: the corner shop first (the Late Shelf, its
 * keeper restocking under the awning), then Number 14's door and the icy
 * step, then everybody at the kerb where the car's pick-up starts. The
 * last marks are the ride's own first marks (`RideSet`), so the cut joins.
 */

const STREET_END = 22.0;
const N14_DOOR: PlanPoint = [-18.3, 16.65];
const SHOP_DOOR: PlanPoint = [-31.6, 16.9];
/** The ride's waiting marks, the car at the kerb at x -21.5, z 21.9, nose down the Row. */
const RIDE_BOSS: PlanPoint = [-21.84, 20.41];
const RIDE_GYM: PlanPoint = [-21.73, 23.39];
const RIDE_OWL: PlanPoint = [-22.7, 20.41];
const RIDE_BILL: PlanPoint = [-22.7, 23.39];
const RIDE_LEFT: PlanPoint = [-22.7, 19.3];
const UNDER_AWNING_OWL: PlanPoint = [-30.6, 17.7];
const UNDER_AWNING_BILL: PlanPoint = [-29.8, 17.95];
const WALK_FROM_SHOP = 6.2;
const AT_KERB = 15.4;

const STREET_OWL: readonly Blocking[] = [
  {
    from: 0,
    to: 1.4,
    at: UNDER_AWNING_OWL,
    look: UNDER_AWNING_BILL,
    clip: 'listen',
    expression: 'neutral',
  },
  {
    from: 1.4,
    to: 4.0,
    at: UNDER_AWNING_OWL,
    facing: 30,
    clip: 'look-around',
    expression: 'surprised',
  },
  {
    from: 4.0,
    to: WALK_FROM_SHOP,
    at: UNDER_AWNING_OWL,
    look: 'billpayer',
    clip: 'shiver',
    expression: 'sad',
  },
  {
    from: WALK_FROM_SHOP,
    to: AT_KERB,
    path: [UNDER_AWNING_OWL, [-26.0, 18.6], [-23.6, 19.6], RIDE_OWL],
  },
  { from: AT_KERB, to: STREET_END, at: RIDE_OWL, facing: 90, expression: 'neutral' },
];

const STREET_BILL: readonly Blocking[] = [
  {
    from: 0,
    to: 4.0,
    at: UNDER_AWNING_BILL,
    look: 'nightowl',
    clip: 'listen',
    expression: 'neutral',
  },
  {
    from: 4.0,
    to: WALK_FROM_SHOP,
    at: UNDER_AWNING_BILL,
    look: 'nightowl',
    clip: 'talk',
    expression: 'neutral',
  },
  {
    from: WALK_FROM_SHOP,
    to: AT_KERB + 1.2,
    path: [UNDER_AWNING_BILL, [-26.0, 19.0], [-23.4, 22.2], RIDE_BILL],
  },
  { from: AT_KERB + 1.2, to: STREET_END, at: RIDE_BILL, facing: 90, expression: 'neutral' },
];

const STREET_FREELOADER: readonly Blocking[] = [
  { from: 0, to: 2.2, path: [SHOP_DOOR, [-31.2, 17.9]], expression: 'happy', sauce: 0.7 },
  {
    from: 2.2,
    to: WALK_FROM_SHOP + 0.6,
    at: [-31.2, 17.9],
    facing: 20,
    action: 'eat',
    expression: 'happy',
    sauce: 0.7,
  },
  {
    from: WALK_FROM_SHOP + 0.6,
    to: AT_KERB + 1.6,
    path: [[-31.2, 17.9], [-26.0, 18.4], RIDE_LEFT],
    sauce: 0.7,
  },
  {
    from: AT_KERB + 1.6,
    to: STREET_END,
    at: RIDE_LEFT,
    facing: 90,
    action: 'eat',
    expression: 'happy',
    sauce: 0.7,
  },
];

const STREET_SHOPKEEPER: readonly Blocking[] = [
  {
    from: 0,
    to: STREET_END,
    at: [-33.4, 17.5],
    facing: 140,
    clip: 'load-bag',
    expression: 'neutral',
  },
];

const STEP: PlanPoint = [-18.3, 17.25];
const SLIP = 7.6;

const STREET_BOSS: readonly Blocking[] = [
  { from: 0, to: 6.0, at: [-18.3, 16.2], facing: 0, expression: 'neutral' },
  { from: 6.0, to: 7.4, path: [[-18.3, 16.2], N14_DOOR, [-18.9, 18.1]] },
  {
    from: 7.4,
    to: 9.4,
    at: [-18.9, 18.1],
    look: 'gymbro',
    clip: 'double-take',
    expression: 'surprised',
  },
  {
    from: 9.4,
    to: 11.6,
    at: [-18.9, 18.1],
    look: 'gymbro',
    clip: 'facepalm',
    expression: 'frustrated',
  },
  { from: 11.6, to: AT_KERB + 0.4, path: [[-18.9, 18.1], [-20.4, 19.6], RIDE_BOSS] },
  { from: AT_KERB + 0.4, to: STREET_END, at: RIDE_BOSS, facing: 270, expression: 'neutral' },
];

const STREET_GYM: readonly Blocking[] = [
  { from: 0, to: 6.6, at: [-18.0, 15.9], facing: 0, expression: 'happy' },
  { from: 6.6, to: SLIP, path: [[-18.0, 15.9], STEP], expression: 'happy' },
  { from: SLIP, to: 9.7, at: STEP, facing: 0, clip: 'slip-fall', expression: 'surprised' },
  { from: 9.7, to: 11.6, at: STEP, look: 'boss', clip: 'pose-flex', expression: 'smug' },
  { from: 11.6, to: AT_KERB + 1.6, path: [STEP, [-19.6, 19.4], [-20.6, 22.6], RIDE_GYM] },
  { from: AT_KERB + 1.6, to: STREET_END, at: RIDE_GYM, facing: 270, expression: 'happy' },
];

export const MEET_STREET: MeetSlotTake = {
  id: 'street',
  interior: 'market-row',
  weather: 'sleet',
  scene: {
    id: 'meet-street',
    title: 'Meet the Roommates: the Row in the sleet',
    scenarios: [],
    seconds: STREET_END,
    hour: 12.5,
    cast: [
      { id: 'nightowl', blocking: STREET_OWL },
      { id: 'billpayer', blocking: STREET_BILL },
      { id: 'freeloader', blocking: STREET_FREELOADER },
      { id: 'shopkeeper', blocking: STREET_SHOPKEEPER },
      { id: 'boss', blocking: STREET_BOSS },
      { id: 'gymbro', blocking: STREET_GYM },
    ],
    lines: [],
    doors: [],
    props: [],
    fridge: [],
    dressing: [],
    struck: [],
    camera: [
      /* The Late Shelf from across the pavement, the sleet in the light. */
      { t: 0, target: [-30.8, 1.0, 17.6], azimuth: 25, pitch: 8, distance: 4.6 },
      { t: 5.95, target: [-30.4, 1.0, 17.8], azimuth: 30, pitch: 8, distance: 4.0 },
      /* Number 14's door, and the step. */
      { t: 6.0, target: [-18.5, 0.85, 17.4], azimuth: 340, pitch: 9, distance: 4.4, cut: true },
      { t: 11.55, target: [-18.5, 0.8, 17.6], azimuth: 344, pitch: 9, distance: 3.6 },
      /* All of them to the kerb, framed as the ride's first shot frames the car. */
      { t: 11.6, target: [-21.4, 1.0, 21.2], azimuth: 45, pitch: 9, distance: 8.6, cut: true },
      { t: STREET_END, target: [-21.5, 1.0, 21.4], azimuth: 46, pitch: 7, distance: 7.6 },
    ],
  },
  script: {
    player: 'billpayer',
    day: 6,
    minutes: [12 * 60 + 30, 12 * 60 + 33],
    purseMinor: 4_200,
    meters: { health: [80, 79], hunger: [53, 52], sanity: [40, 42] },
    rooms: [{ t: 0, name: 'Market Row' }],
    closeUps: [],
    stick: [],
    taps: [],
    typing: [],
  },
  night: false,
  stage: { devices: [], sweeps: [], floor: {}, things: [] },
  voices: [
    { id: 'F1-48', who: 'nightowl', at: 1.6 },
    { id: 'F1-49', who: 'billpayer', at: 4.2 },
    { id: 'F1-50', who: 'gymbro', at: 9.9 },
  ],
  sounds: [
    { at: 0, sound: 'tone-street' },
    { at: 0.2, sound: 'shop-bell' },
    { at: 6.0, sound: 'door-open' },
    { at: SLIP + 0.5, sound: 'splash' },
  ],
  title: { at: 0.6, place: 'Market Row', detail: 'Outside Number 14 · 12:30' },
};
