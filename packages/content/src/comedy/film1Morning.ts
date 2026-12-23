/**
 * Film 1, reel two: the morning in Flat 3B, played as the Night Owl.
 *
 * Comedy library entries (`docs/founder/COMEDY-LIBRARY.md`):
 * - #123, alarm clock war: his third alarm, the first two are decoys.
 * - #37, bathroom occupation: "I was just getting ready."
 * - #6, the mysterious missing milk, as a yoghurt: asked in the group chat
 *   while the thief eats it in plain sight across the room.
 * - #34 and #38, the invisible cleaner and the fake chore: one spoon washed,
 *   the kitchen declared spotless.
 *
 * The player walks him with the stick from the bed to the bathroom and on
 * to the table, and texts the flat on the phone; the camera follows him and
 * cuts in close on the reactions.
 */

import type { Blocking, DirectedLine, DirectedScene, PlanPoint, ShotKey } from './directed.js';
import type { ReelScript } from './film.js';
import { CEILING_FIXTURES } from './film1Set.js';

/* Marks on the floor plan of Flat 3B, metres. */
const BESIDE_BED: PlanPoint = [5.65, 7.3];
const BATH_DOOR: PlanPoint = [10.35, 5.6];
const MIRROR: PlanPoint = [9.95, 7.05];
const BEHIND_CHAIR: PlanPoint = [6.7, 1.78];
const COUNTER: PlanPoint = [10.85, 2.35];
const SINK: PlanPoint = [10.95, 1.1];
const FACING_THIEF: PlanPoint = [9.1, 2.55];
const BILL_STOP: PlanPoint = [10.0, 2.85];
const BILL_ROOM: PlanPoint = [2.3, 7.3];

const NIGHT_OWL: readonly Blocking[] = [
  /* Asleep through the first two alarms; the third one wins. */
  {
    from: 0,
    to: 5.4,
    at: [6.8, 7.78],
    rest: 'bed-b',
    restPose: 'lie',
    action: 'lie',
    clip: 'sleep-bed',
    expression: 'asleep',
  },
  { from: 5.4, to: 6.4, at: BESIDE_BED, facing: 90, expression: 'sleepy', gesture: 'yawn' },
  /* The player has the stick: down the corridor to the bathroom. */
  {
    from: 6.4,
    to: 11.4,
    path: [BESIDE_BED, [6.0, 6.5], [6.0, 5.5], [9.0, 5.5], BATH_DOOR],
    expression: 'sleepy',
  },
  { from: 11.4, to: 17.0, at: BATH_DOOR, look: 'gymbro', expression: 'sleepy', clip: 'talk' },
  { from: 17.0, to: 21.6, at: BATH_DOOR, look: 'gymbro', expression: 'frustrated', clip: 'talk' },
  /* Eyes on: the reaction, close. */
  {
    from: 21.6,
    to: 23.4,
    at: BATH_DOOR,
    look: 'gymbro',
    expression: 'frustrated',
    clip: 'eye-roll',
  },
  /* To the table, and the phone. */
  {
    from: 23.4,
    to: 29.0,
    path: [BATH_DOOR, [9.0, 5.5], [9.0, 4.5], [8.55, 3.0], [8.4, 1.72], BEHIND_CHAIR],
    expression: 'neutral',
  },
  {
    from: 29.0,
    to: 46.2,
    at: BEHIND_CHAIR,
    rest: 'chair-1',
    action: 'sit',
    clip: 'phone',
    fallback: 'talk',
  },
  /* Off the chair, and across to the evidence. */
  {
    from: 46.2,
    to: 47.0,
    at: BEHIND_CHAIR,
    look: 'freeloader',
    expression: 'surprised',
    clip: 'double-take',
  },
  {
    from: 47.0,
    to: 49.6,
    path: [BEHIND_CHAIR, [8.45, 1.72], FACING_THIEF],
    expression: 'surprised',
  },
  {
    from: 49.6,
    to: 52.4,
    at: FACING_THIEF,
    look: 'freeloader',
    expression: 'angry',
    clip: 'argue-point',
  },
  {
    from: 52.4,
    to: 63.0,
    at: FACING_THIEF,
    look: 'freeloader',
    expression: 'frustrated',
    clip: 'listen',
  },
  {
    from: 63.0,
    to: 70.5,
    at: FACING_THIEF,
    look: 'freeloader',
    expression: 'happy',
    clip: 'laugh',
  },
];

const GYM_BRO: readonly Blocking[] = [
  /* In the bathroom since before anyone was up, doing his face. */
  { from: 0, to: 4.0, at: MIRROR, facing: -90, expression: 'angry', clip: 'argue' },
  { from: 4.0, to: 14.2, at: MIRROR, facing: -90, expression: 'smug', clip: 'hands-hips' },
  { from: 14.2, to: 22.0, at: MIRROR, look: 'nightowl', expression: 'smug', clip: 'talk' },
  { from: 22.0, to: 70.5, at: MIRROR, facing: -90, expression: 'happy', clip: 'hands-hips' },
];

const FREELOADER: readonly Blocking[] = [
  /* At the counter all morning, with somebody's yoghurt. */
  { from: 0, to: 30.0, at: COUNTER, facing: 90, expression: 'hungry', action: 'stand-use' },
  {
    from: 30.0,
    to: 49.0,
    at: COUNTER,
    facing: 90,
    expression: 'happy',
    action: 'eat',
    carry: ['yoghurt-pot'],
  },
  {
    from: 49.0,
    to: 52.4,
    at: COUNTER,
    look: 'nightowl',
    expression: 'guilty',
    clip: 'caught-freeze',
    carry: ['yoghurt-pot'],
  },
  {
    from: 52.4,
    to: 55.2,
    at: COUNTER,
    look: 'nightowl',
    expression: 'smug',
    action: 'eat',
    carry: ['yoghurt-pot'],
  },
  { from: 55.2, to: 57.8, at: COUNTER, look: 'billpayer', expression: 'guilty', clip: 'listen' },
  /* One spoon. */
  { from: 57.8, to: 58.8, path: [COUNTER, SINK], expression: 'neutral' },
  { from: 58.8, to: 61.0, at: SINK, facing: 90, action: 'scrub', expression: 'neutral' },
  { from: 61.0, to: 63.2, at: SINK, look: 'billpayer', clip: 'hands-hips', expression: 'smug' },
  { from: 63.2, to: 65.6, at: SINK, look: 'billpayer', clip: 'listen', expression: 'embarrassed' },
  { from: 65.6, to: 70.5, at: SINK, look: 'billpayer', clip: 'shrug', expression: 'smug' },
];

const BILL_PAYER: readonly Blocking[] = [
  /* In his room with the bills until the kitchen needs him. */
  { from: 0, to: 46.0, at: BILL_ROOM, facing: 180, expression: 'neutral' },
  {
    from: 46.0,
    to: 54.0,
    path: [BILL_ROOM, [2.3, 5.5], [9.0, 5.5], [9.0, 4.4], [9.1, 3.0], BILL_STOP],
    expression: 'neutral',
  },
  {
    from: 54.0,
    to: 57.8,
    at: BILL_STOP,
    look: 'freeloader',
    expression: 'neutral',
    clip: 'argue-point',
  },
  {
    from: 57.8,
    to: 63.2,
    at: BILL_STOP,
    look: 'freeloader',
    expression: 'neutral',
    clip: 'listen',
  },
  {
    from: 63.2,
    to: 65.6,
    at: BILL_STOP,
    look: 'freeloader',
    expression: 'frustrated',
    clip: 'hands-hips',
  },
  {
    from: 65.6,
    to: 70.5,
    at: BILL_STOP,
    look: 'freeloader',
    expression: 'frustrated',
    clip: 'facepalm',
  },
];

const LINES: readonly DirectedLine[] = [
  { who: 'gymbro', from: 1.0, to: 3.4, text: 'Your alarm! AGAIN!', tone: 'shout' },
  {
    who: 'nightowl',
    from: 3.6,
    to: 6.2,
    text: 'That was alarm three. One and two are decoys.',
    tone: 'say',
  },
  { who: 'nightowl', from: 11.8, to: 13.8, text: 'I need the bathroom.', tone: 'say' },
  { who: 'gymbro', from: 14.2, to: 16.8, text: "Ten minutes. I'm doing my face.", tone: 'say' },
  { who: 'nightowl', from: 17.0, to: 19.2, text: 'You said that an hour ago.', tone: 'say' },
  { who: 'gymbro', from: 19.4, to: 21.6, text: 'I was just getting ready.', tone: 'say' },
  { who: 'nightowl', from: 49.8, to: 52.2, text: 'Is that his yoghurt?', tone: 'shout' },
  { who: 'freeloader', from: 52.6, to: 55.0, text: "Evidence. I'm destroying it.", tone: 'say' },
  { who: 'billpayer', from: 55.2, to: 57.6, text: "Kitchen's on your list today.", tone: 'say' },
  { who: 'freeloader', from: 61.0, to: 63.0, text: 'Kitchen. Spotless.', tone: 'say' },
  { who: 'billpayer', from: 63.2, to: 65.4, text: 'You washed one spoon.', tone: 'say' },
  {
    who: 'freeloader',
    from: 65.6,
    to: 68.6,
    text: 'The rest were already clean. Spiritually.',
    tone: 'say',
  },
];

/** Gameplay framing: over the player's shoulder, the room round him. */
function follow(t: number, azimuth = 14, distance = 6.2, pitch = 44): ShotKey {
  return { t, follow: 'nightowl', target: [0, 0.7, 0], azimuth, pitch, distance };
}

const CAMERA: readonly ShotKey[] = [
  /* The bedroom: the bed and the bathroom wall beyond it. */
  { t: 0, target: [7.6, 0.6, 7.3], azimuth: 12, pitch: 46, distance: 6.4 },
  { t: 3.4, target: [6.9, 0.55, 7.4], azimuth: 10, pitch: 40, distance: 4.4 },
  /* Up and away down the corridor. */
  follow(6.4, 8, 5.6, 46),
  follow(11.0, 18, 5.6, 44),
  /* The standoff at the bathroom door. */
  { t: 12.4, target: [10.2, 0.85, 6.4], azimuth: 22, pitch: 30, distance: 4.4 },
  { t: 20.6, target: [10.2, 0.9, 6.3], azimuth: 24, pitch: 28, distance: 4.0 },
  /* Eyes on: his face, close. */
  { t: 21.6, target: [10.35, 0.78, 5.6], azimuth: 40, pitch: 12, distance: 1.35, cut: true },
  { t: 23.3, target: [10.35, 0.78, 5.6], azimuth: 36, pitch: 12, distance: 1.25 },
  follow(23.4, 18, 6.0, 44),
  follow(28.6, 14, 5.4, 40),
  /* The phone, across the table. */
  { t: 29.6, target: [6.6, 0.8, 2.5], azimuth: 8, pitch: 30, distance: 3.6 },
  { t: 45.6, target: [6.7, 0.8, 2.5], azimuth: 12, pitch: 30, distance: 3.9 },
  /* The thief, in plain sight. */
  { t: 47.0, target: [9.6, 0.85, 2.5], azimuth: 4, pitch: 34, distance: 5.0 },
  { t: 52.2, target: [9.6, 0.85, 2.5], azimuth: 4, pitch: 33, distance: 4.8 },
  /* Eyes on the Freeloader: "Evidence." */
  { t: 52.4, target: [10.85, 0.8, 2.35], azimuth: -50, pitch: 10, distance: 1.4, cut: true },
  { t: 55.1, target: [10.85, 0.8, 2.35], azimuth: -46, pitch: 10, distance: 1.3 },
  { t: 55.2, target: [10.1, 0.85, 2.6], azimuth: 8, pitch: 32, distance: 5.0, cut: true },
  { t: 61.0, target: [10.4, 0.85, 2.2], azimuth: 10, pitch: 28, distance: 4.0 },
  { t: 65.6, target: [10.2, 0.85, 2.4], azimuth: 12, pitch: 28, distance: 4.2 },
  { t: 70.5, target: [9.9, 0.8, 2.6], azimuth: 16, pitch: 34, distance: 5.6 },
];

export const FILM1_MORNING: DirectedScene = {
  id: 'film1-morning',
  title: 'A Day in Flat 3B: morning',
  scenarios: [123, 37, 6, 34, 38],
  seconds: 70.5,
  hour: 8.5,
  cast: [
    { id: 'nightowl', blocking: NIGHT_OWL },
    { id: 'gymbro', blocking: GYM_BRO },
    { id: 'freeloader', blocking: FREELOADER },
    { id: 'billpayer', blocking: BILL_PAYER },
  ],
  lines: LINES,
  doors: [],
  props: [],
  fridge: ['yoghurt-pot', 'fresh-milk', 'eggs-dozen', 'block-cheese', 'orange-fizz'],
  dressing: [],
  struck: CEILING_FIXTURES,
  camera: CAMERA,
  cues: [
    { at: 0.6, sound: 'alarm' },
    { at: 21.7, sound: 'stingDouble' },
    { at: 46.2, sound: 'stingCatch' },
    { at: 52.8, sound: 'munch' },
    { at: 53.6, sound: 'munch' },
    { at: 59.0, sound: 'clink' },
    { at: 66.0, sound: 'stingTrombone' },
  ],
};

export const FILM1_MORNING_SCRIPT: ReelScript = {
  player: 'nightowl',
  day: 4,
  minutes: [7 * 60 + 2, 7 * 60 + 58],
  purseMinor: 10_000,
  meters: { health: [78, 76], hunger: [38, 30], sanity: [70, 52] },
  rooms: [
    { t: 0, name: 'Bedroom' },
    { t: 7.6, name: 'Hall' },
    { t: 10.8, name: 'Bathroom' },
    { t: 26.0, name: 'Kitchen' },
  ],
  closeUps: [
    { from: 21.5, to: 23.4 },
    { from: 52.3, to: 55.2 },
  ],
  stick: [
    { from: 6.4, to: 11.4 },
    { from: 23.4, to: 29.0 },
    { from: 47.0, to: 49.6 },
  ],
  taps: [
    { t: 29.8, target: 'phone-key' },
    { t: 30.8, target: 'phone-app-messages' },
    { t: 31.7, target: 'phone-thread-row' },
    { t: 43.6, target: 'phone-send' },
    { t: 45.6, target: 'phone-close' },
  ],
  typing: [
    { t: 39.4, to: 43.0, target: 'phone-compose', text: 'Not me. I was asleep. Allegedly.' },
  ],
  chat: {
    name: 'Flat 3B',
    members: ['gymbro', 'billpayer', 'freeloader', 'boss'],
    typingLead: 0.9,
    posts: [
      { t: 32.6, from: 'gymbro', text: 'Who ate my yoghurt?' },
      { t: 34.2, from: 'billpayer', text: 'Rent is due Friday.' },
      { t: 35.6, from: 'billpayer', text: 'This is your reminder. And your other reminder.' },
      { t: 37.2, from: 'freeloader', text: "Define 'ate'." },
      { t: 38.4, from: 'boss', text: 'HA. HA. HAAA.' },
      { t: 44.6, from: 'gymbro', text: 'Suspicious.' },
    ],
  },
};
