/**
 * Film 1, the last reel: the evening in Flat 3B.
 *
 * Comedy library #57, the heating bill argument: the Bill-Payer turns it
 * down, the Gym Bro can see his breath. The Boss calls a family meeting and
 * the row ends in a hug, and the night ends on the sofa.
 */

import type { Blocking, DirectedLine, DirectedScene, PlanPoint, ShotKey } from './directed.js';
import type { ReelScript } from './film.js';
import { CEILING_FIXTURES, SOFA_CONSOLE } from './film1Set.js';

const THERMOSTAT: PlanPoint = [0.62, 1.55];
const ROW_SPOT: PlanPoint = [2.35, 2.05];
const GYM_SPOT: PlanPoint = [3.2, 2.0];
const SOFA_FRONT: PlanPoint = [5.75, 3.25];
const BEHIND_SOFA_L: PlanPoint = [3.3, 4.75];
const BEHIND_SOFA_M: PlanPoint = [4.2, 4.8];
const BEHIND_SOFA_R: PlanPoint = [5.05, 4.75];
const HALL: PlanPoint = [0.75, 2.7];

const BILL_PAYER: readonly Blocking[] = [
  { from: 0, to: 3.6, at: THERMOSTAT, facing: -90, action: 'stand-use', expression: 'neutral' },
  { from: 3.6, to: 5.0, path: [THERMOSTAT, ROW_SPOT], expression: 'neutral' },
  { from: 5.0, to: 6.6, at: ROW_SPOT, look: 'gymbro', clip: 'listen', expression: 'neutral' },
  {
    from: 6.6,
    to: 10.0,
    at: ROW_SPOT,
    look: 'gymbro',
    clip: 'argue-point',
    expression: 'frustrated',
  },
  { from: 10.0, to: 17.0, at: ROW_SPOT, look: 'boss', clip: 'listen', expression: 'neutral' },
  /* The duet hug. */
  { from: 17.0, to: 22.4, at: ROW_SPOT, look: 'gymbro', clip: 'hug', expression: 'embarrassed' },
  {
    from: 22.4,
    to: 25.0,
    path: [ROW_SPOT, [3.2, 2.6], [3.0, 4.4], BEHIND_SOFA_M],
    expression: 'happy',
  },
  { from: 25.0, to: 30.0, at: BEHIND_SOFA_M, facing: 180, clip: 'hug', expression: 'happy' },
];

const GYM_BRO: readonly Blocking[] = [
  { from: 0, to: 4.6, at: GYM_SPOT, look: 'billpayer', clip: 'listen', expression: 'surprised' },
  { from: 4.6, to: 7.0, at: GYM_SPOT, look: 'billpayer', clip: 'shiver', expression: 'sad' },
  {
    from: 7.0,
    to: 17.0,
    at: GYM_SPOT,
    look: 'billpayer',
    clip: 'shiver',
    expression: 'frustrated',
  },
  { from: 17.0, to: 22.4, at: GYM_SPOT, look: 'billpayer', clip: 'hug', expression: 'happy' },
  {
    from: 22.4,
    to: 25.4,
    path: [GYM_SPOT, [3.6, 2.7], [5.6, 4.5], BEHIND_SOFA_R],
    expression: 'happy',
  },
  { from: 25.4, to: 30.0, at: BEHIND_SOFA_R, facing: 180, clip: 'hug', expression: 'happy' },
];

const FREELOADER: readonly Blocking[] = [
  /* The whole sofa, until somebody else wants half of it. */
  { from: 0, to: 30.0, at: [4.2, 3.9], rest: 'sofa', seat: 0, action: 'sit', expression: 'happy' },
];

const NIGHT_OWL: readonly Blocking[] = [
  { from: 0, to: 5.6, at: [6.0, 5.5], look: 'billpayer', expression: 'neutral' },
  /* The player walks him in to the sofa. */
  { from: 5.6, to: 9.6, path: [[6.0, 5.5], [6.0, 4.6], SOFA_FRONT], expression: 'neutral' },
  {
    from: 9.6,
    to: 12.4,
    at: SOFA_FRONT,
    look: 'freeloader',
    clip: 'listen',
    expression: 'neutral',
  },
  {
    from: 12.4,
    to: 30.0,
    at: SOFA_FRONT,
    rest: 'sofa',
    seat: 1,
    action: 'sit',
    expression: 'happy',
  },
];

const BOSS: readonly Blocking[] = [
  { from: 0, to: 12.0, at: [-1.4, 2.7], facing: 90, expression: 'happy' },
  { from: 12.0, to: 14.2, path: [[-0.6, 2.7], HALL, [1.6, 2.6]], expression: 'happy' },
  { from: 14.2, to: 17.0, at: [1.6, 2.6], look: 'billpayer', clip: 'cheer', expression: 'happy' },
  { from: 17.0, to: 22.4, at: [1.6, 2.6], look: 'gymbro', clip: 'laugh', expression: 'happy' },
  {
    from: 22.4,
    to: 25.6,
    path: [[1.6, 2.6], [2.4, 3.0], [2.7, 4.5], BEHIND_SOFA_L],
    expression: 'happy',
  },
  { from: 25.6, to: 30.0, at: BEHIND_SOFA_L, facing: 180, clip: 'cheer', expression: 'happy' },
];

const LINES: readonly DirectedLine[] = [
  { who: 'billpayer', from: 1.0, to: 3.4, text: 'Heating goes down two degrees.', tone: 'say' },
  { who: 'gymbro', from: 4.6, to: 6.6, text: 'I can see my breath.', tone: 'shout' },
  {
    who: 'billpayer',
    from: 6.8,
    to: 9.8,
    text: 'Wear a jumper. The bill is the size of a sofa.',
    tone: 'say',
  },
  {
    who: 'freeloader',
    from: 10.0,
    to: 12.2,
    text: "Speaking of sofas. This one's full.",
    tone: 'say',
  },
  { who: 'boss', from: 14.2, to: 16.8, text: 'Family meeting! Hug it out. Now.', tone: 'shout' },
  { who: 'gymbro', from: 17.2, to: 19.8, text: 'Fine. But this counts as heating.', tone: 'say' },
  { who: 'billpayer', from: 20.0, to: 22.4, text: 'It does, actually.', tone: 'say' },
  { who: 'nightowl', from: 26.0, to: 28.4, text: 'Same time tomorrow?', tone: 'say' },
];

function follow(t: number, azimuth = 10, distance = 6.0, pitch = 42): ShotKey {
  return { t, follow: 'nightowl', target: [0, 0.7, 0], azimuth, pitch, distance };
}

const CAMERA: readonly ShotKey[] = [
  /* The row by the thermostat. */
  { t: 0, target: [2.4, 0.85, 2.4], azimuth: 18, pitch: 36, distance: 6.2 },
  { t: 5.0, target: [2.6, 0.9, 2.1], azimuth: 14, pitch: 30, distance: 4.4 },
  follow(5.8, 14, 5.8, 42),
  follow(9.6, 8, 5.6, 40),
  { t: 10.4, target: [4.4, 0.8, 3.0], azimuth: 2, pitch: 34, distance: 6.2 },
  { t: 13.8, target: [2.6, 0.9, 2.4], azimuth: 4, pitch: 32, distance: 5.6 },
  /* Eyes on the hug. */
  { t: 17.0, target: [2.68, 0.85, 2.05], azimuth: 22, pitch: 16, distance: 2.6, cut: true },
  { t: 22.2, target: [2.68, 0.85, 2.05], azimuth: 16, pitch: 16, distance: 2.4 },
  /* Everyone on the sofa: from the television's side. */
  { t: 22.4, target: [4.2, 0.8, 3.9], azimuth: 168, pitch: 26, distance: 4.4, cut: true },
  { t: 30.0, target: [4.2, 0.9, 4.0], azimuth: 164, pitch: 22, distance: 3.3 },
];

export const FILM1_EVENING: DirectedScene = {
  id: 'film1-evening',
  title: 'A Day in Flat 3B: evening',
  scenarios: [57],
  seconds: 30,
  hour: 21.5,
  cast: [
    { id: 'billpayer', blocking: BILL_PAYER },
    { id: 'gymbro', blocking: GYM_BRO },
    { id: 'freeloader', blocking: FREELOADER },
    { id: 'nightowl', blocking: NIGHT_OWL },
    { id: 'boss', blocking: BOSS },
  ],
  lines: LINES,
  doors: [],
  props: [],
  fridge: ['fresh-milk', 'sliced-bread', 'orange-fizz'],
  dressing: [],
  /* The Boss Lady comes in past the sofa's shoulder, where the console stands. */
  struck: [...CEILING_FIXTURES, ...SOFA_CONSOLE],
  camera: CAMERA,
  cues: [
    { at: 1.4, sound: 'clink' },
    { at: 17.1, sound: 'stingReveal' },
  ],
};

export const FILM1_EVENING_SCRIPT: ReelScript = {
  player: 'nightowl',
  day: 4,
  minutes: [21 * 60 + 30, 21 * 60 + 58],
  /* What the shop left in the purse. */
  purseMinor: 900,
  meters: { health: [70, 72], hunger: [62, 64], sanity: [44, 80] },
  rooms: [{ t: 0, name: 'Living room' }],
  closeUps: [
    { from: 16.9, to: 22.4 },
    { from: 22.4, to: 30.0 },
  ],
  stick: [{ from: 5.6, to: 9.6 }],
  taps: [],
  typing: [],
};
