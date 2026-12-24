/**
 * The gate scene: Flat 3B at 3am, three raccoons, one fridge, one slice.
 *
 * It plays three entries of the comedy library in one chain
 * (`docs/founder/COMEDY-LIBRARY.md` §A):
 *
 * - #1, the midnight kitchen thief: the Freeloader raids the Gym Bro's
 *   labelled wrap, is caught, and makes the founder's own excuse.
 * - #4, the thief with bad timing: the food goes behind his back, and the
 *   sauce stays on his face.
 * - #3, the last slice: a stare-off over the pizza box, a fake phone call,
 *   and a grab.
 *
 * Each raccoon reacts as himself (library §3):
 * - the Freeloader denies it with the food still on his face;
 * - the Gym Bro wants paying back in protein;
 * - the Bill-Payer, the sensible one, says almost nothing, takes the slice
 *   and orders a fridge lock.
 *
 * The lines are the game's own, from the bits that play these entries in
 * `wave1.ts`, plus the founder's excuse word for word.
 *
 * Timing follows `docs/research/2026-12-15-apartment-quality.md` §5:
 * - set up, act, then hold on the reaction;
 * - a still beat before every punchline;
 * - two raccoons caught, then the third one wins;
 * - slow walks against a fast grab.
 *
 * The camera never cuts.
 */

import { REST } from '../interactions.js';
import type { InteriorObjectDef } from '../apartment/types.js';
import type { Blocking, DirectedLine, DirectedScene, PlanPoint } from './directed.js';

/* Marks on the floor plan of Flat 3B, in metres. */
const FRIDGE: PlanPoint = [8.6, 1.5];
const EATING: PlanPoint = [8.65, 1.62];
const CATCH: PlanPoint = [10.15, 2.3];
const SLICE: PlanPoint = [7.85, 3.16];
const TABLE_EAST: PlanPoint = [8.47, 3.12];
const TABLE_WEST: PlanPoint = [6.27, 3.12];
const BILL_STOP: PlanPoint = [9.25, 2.55];
const BILL_EATS: PlanPoint = [8.75, 1.62];

/** Where each raccoon waits, out of the shot, before his entrance. */
const OFFSTAGE_GYM: PlanPoint = [2.6, 5.5];
const OFFSTAGE_BILL: PlanPoint = [1.0, 5.5];

const FREELOADER: readonly Blocking[] = [
  /* The sneak: out of his room and down the corridor, slow and hungry. */
  {
    from: 0,
    to: 6,
    path: [[9.9, 5.5], [9.3, 5.5], [9.3, 4.2], [9.0, 2.4], FRIDGE],
    clip: 'sneak',
    expression: 'hungry',
  },
  { from: 6, to: 6.6, at: FRIDGE, facing: 180, expression: 'hungry', gesture: 'look' },
  { from: 6.6, to: 8.2, at: FRIDGE, facing: 180, action: 'reach', expression: 'happy' },
  { from: 8.2, to: 8.8, at: EATING, facing: 35, expression: 'happy', carry: ['sandwich-wrap'] },
  {
    from: 8.8,
    to: 9.8,
    at: EATING,
    facing: 35,
    action: 'eat',
    expression: 'happy',
    carry: ['sandwich-wrap'],
    sauce: 0.5,
  },
  {
    from: 9.8,
    to: 13.6,
    at: EATING,
    facing: 35,
    action: 'eat',
    expression: 'happy',
    carry: ['sandwich-wrap'],
    sauce: 1,
  },
  /* Caught. A frozen beat before anybody speaks. */
  {
    from: 13.6,
    to: 14.4,
    at: EATING,
    look: 'gymbro',
    clip: 'caught-freeze',
    expression: 'surprised',
    gesture: 'notice',
    carry: ['sandwich-wrap'],
    sauce: 1,
  },
  {
    from: 14.4,
    to: 17.6,
    at: EATING,
    look: 'gymbro',
    clip: 'hide-behind-back',
    expression: 'guilty',
    sauce: 1,
  },
  {
    from: 17.6,
    to: 20.3,
    at: EATING,
    look: 'gymbro',
    clip: 'talk',
    fallback: 'wave',
    expression: 'smug',
    sauce: 1,
  },
  {
    from: 20.3,
    to: 22.7,
    at: EATING,
    look: 'gymbro',
    clip: 'hide-behind-back',
    expression: 'neutral',
    sauce: 1,
  },
  /* The excuse, after a held beat. */
  {
    from: 22.7,
    to: 25.4,
    at: EATING,
    look: 'gymbro',
    clip: 'talk',
    expression: 'smug',
    sauce: 1,
  },
  // Caught with it on his face: he turns it to us, deadpan, and the camera pushes in.
  { from: 25.4, to: 27.1, at: EATING, facing: 18, expression: 'embarrassed', sauce: 1 },
  {
    from: 27.1,
    to: 28.7,
    at: EATING,
    look: 'gymbro',
    clip: 'shrug',
    expression: 'embarrassed',
    sauce: 1,
  },
  /* Both of them see the pizza box at once. */
  { from: 28.7, to: 29.7, at: EATING, look: SLICE, expression: 'hungry', sauce: 1 },
  {
    from: 29.7,
    to: 31.9,
    path: [EATING, [8.6, 2.4], TABLE_EAST],
    expression: 'hungry',
    sauce: 1,
  },
  /* The stare-off: held, silent. */
  { from: 31.9, to: 33.6, at: TABLE_EAST, look: SLICE, expression: 'hungry', sauce: 1 },
  { from: 33.6, to: 36.4, at: TABLE_EAST, look: 'gymbro', expression: 'angry', sauce: 1 },
  { from: 36.4, to: 39.0, at: TABLE_EAST, look: 'gymbro', clip: 'phone', sauce: 1 },
  /* The grab: the one fast thing in the scene. */
  { from: 39.0, to: 39.6, at: TABLE_EAST, look: SLICE, action: 'reach', sauce: 1 },
  {
    from: 39.6,
    to: 42.3,
    at: TABLE_EAST,
    look: 'gymbro',
    clip: 'phone',
    expression: 'smug',
    carry: ['cold-pizza-slice'],
    sauce: 1,
  },
  {
    from: 42.3,
    to: 45.5,
    at: TABLE_EAST,
    look: 'gymbro',
    clip: 'caught-freeze',
    expression: 'embarrassed',
    carry: ['cold-pizza-slice'],
    sauce: 1,
  },
  /* The Bill-Payer. */
  {
    from: 45.5,
    to: 46.6,
    at: TABLE_EAST,
    look: 'billpayer',
    expression: 'surprised',
    carry: ['cold-pizza-slice'],
    sauce: 1,
  },
  {
    from: 46.6,
    to: 47.3,
    at: TABLE_EAST,
    look: 'billpayer',
    clip: 'hand-over',
    expression: 'sad',
    sauce: 1,
  },
  { from: 47.3, to: 52.8, at: TABLE_EAST, look: BILL_EATS, expression: 'sad', sauce: 1 },
  { from: 52.8, to: 56, at: TABLE_EAST, look: 'gymbro', expression: 'sad', sauce: 1 },
];

const GYM_BRO: readonly Blocking[] = [
  { from: 0, to: 7.2, at: OFFSTAGE_GYM, facing: 90, expression: 'sleepy' },
  /* Up for water, half asleep, seen coming long before the thief sees him. */
  {
    from: 7.2,
    to: 14.0,
    path: [OFFSTAGE_GYM, [9.3, 5.5], [9.2, 4.2], [9.15, 3.0], CATCH],
    expression: 'sleepy',
    gesture: 'yawn',
  },
  {
    from: 14.0,
    to: 15.0,
    at: CATCH,
    look: 'freeloader',
    expression: 'surprised',
    gesture: 'notice',
  },
  {
    from: 15.0,
    to: 17.6,
    at: CATCH,
    look: 'freeloader',
    clip: 'argue',
    fallback: 'push',
    expression: 'angry',
  },
  { from: 17.6, to: 20.3, at: CATCH, look: 'freeloader', clip: 'listen', expression: 'angry' },
  {
    from: 20.3,
    to: 22.0,
    at: CATCH,
    look: 'freeloader',
    clip: 'hands-hips',
    expression: 'surprised',
  },
  {
    from: 22.0,
    to: 25.4,
    at: CATCH,
    look: 'freeloader',
    clip: 'listen',
    expression: 'frustrated',
  },
  {
    from: 25.4,
    to: 27.1,
    at: CATCH,
    look: 'freeloader',
    clip: 'argue-point',
    fallback: 'push',
    expression: 'angry',
  },
  {
    from: 27.1,
    to: 28.7,
    at: CATCH,
    look: 'freeloader',
    clip: 'hands-hips',
    expression: 'frustrated',
  },
  { from: 28.7, to: 29.7, at: CATCH, look: SLICE, expression: 'hungry', gesture: 'notice' },
  /* The long way round the table, at a march. */
  {
    from: 29.7,
    to: 33.6,
    path: [CATCH, [9.3, 2.6], [9.2, 3.45], [8.4, 4.3], [6.3, 4.4], TABLE_WEST],
    expression: 'hungry',
  },
  { from: 33.6, to: 36.4, at: TABLE_WEST, look: 'freeloader', expression: 'angry' },
  {
    from: 36.4,
    to: 39.0,
    at: TABLE_WEST,
    look: 'freeloader',
    clip: 'eye-roll',
    expression: 'frustrated',
    gesture: 'shift',
  },
  {
    from: 39.0,
    to: 42.3,
    at: TABLE_WEST,
    look: 'freeloader',
    expression: 'surprised',
    gesture: 'notice',
  },
  {
    from: 42.3,
    to: 44.6,
    at: TABLE_WEST,
    look: 'freeloader',
    clip: 'argue-point',
    fallback: 'push',
    expression: 'angry',
  },
  { from: 44.6, to: 45.5, at: TABLE_WEST, look: 'freeloader', expression: 'angry' },
  { from: 45.5, to: 47.3, at: TABLE_WEST, look: 'billpayer', expression: 'surprised' },
  { from: 47.3, to: 52.8, at: TABLE_WEST, look: BILL_EATS, expression: 'frustrated' },
  { from: 52.8, to: 56, at: TABLE_WEST, look: 'freeloader', clip: 'facepalm', expression: 'sad' },
];

const BILL_PAYER: readonly Blocking[] = [
  { from: 0, to: 38.6, at: OFFSTAGE_BILL, facing: 90, expression: 'sleepy' },
  {
    from: 38.6,
    to: 45.5,
    path: [OFFSTAGE_BILL, [9.2, 5.5], [9.15, 4.0], BILL_STOP],
    expression: 'sleepy',
    gesture: 'yawn',
  },
  { from: 45.5, to: 46.3, at: BILL_STOP, look: 'freeloader', expression: 'sleepy' },
  {
    from: 46.3,
    to: 47.3,
    at: BILL_STOP,
    look: 'freeloader',
    clip: 'receive',
    action: 'reach',
    expression: 'neutral',
  },
  {
    from: 47.3,
    to: 49.7,
    at: BILL_STOP,
    look: 'freeloader',
    expression: 'sleepy',
    carry: ['cold-pizza-slice'],
  },
  /* Shuts the fridge on his way past: the lights go down with it. */
  {
    from: 49.7,
    to: 51.9,
    path: [BILL_STOP, [9.1, 2.1], BILL_EATS],
    expression: 'sleepy',
    carry: ['cold-pizza-slice'],
  },
  {
    from: 51.9,
    to: 52.7,
    at: BILL_EATS,
    facing: 180,
    action: 'reach',
    carry: ['cold-pizza-slice'],
  },
  {
    from: 52.7,
    to: 56,
    at: BILL_EATS,
    facing: 20,
    action: 'eat',
    expression: 'happy',
    carry: ['cold-pizza-slice'],
  },
];

const LINES: readonly DirectedLine[] = [
  {
    who: 'freeloader',
    from: 9.9,
    to: 12.9,
    text: 'It says "do not touch". Not "do not eat".',
    tone: 'think',
  },
  {
    who: 'gymbro',
    from: 15.1,
    to: 17.5,
    text: 'That was mine. It had my name on it.',
    tone: 'shout',
  },
  {
    who: 'freeloader',
    from: 17.8,
    to: 20.2,
    text: 'I am only testing your food. Safety first.',
    tone: 'say',
  },
  { who: 'gymbro', from: 20.5, to: 21.9, text: 'At 3am?', tone: 'say' },
  {
    who: 'freeloader',
    from: 22.8,
    to: 25.3,
    text: "Food poisoning doesn't respect office hours.",
    tone: 'say',
  },
  {
    who: 'gymbro',
    from: 25.5,
    to: 27.0,
    text: 'You have sauce all over your face.',
    tone: 'say',
  },
  { who: 'gymbro', from: 27.2, to: 28.6, text: 'You owe me forty grams of protein.', tone: 'say' },
  { who: 'freeloader', from: 36.6, to: 38.9, text: 'Sorry. I have to take this.', tone: 'say' },
  { who: 'freeloader', from: 39.9, to: 42.2, text: 'Yes. Urgent. Pizza related.', tone: 'say' },
  { who: 'gymbro', from: 42.4, to: 44.5, text: 'Your screen is off.', tone: 'shout' },
  { who: 'billpayer', from: 47.5, to: 49.6, text: 'Fridge lock. Ordering it now.', tone: 'say' },
  { who: 'billpayer', from: 53.2, to: 55.6, text: 'Safety first.', tone: 'say' },
];

/** What a flat with three raccoons in it has lying about at 3am. */
const DRESSING: readonly InteriorObjectDef[] = [
  dressed('dishes-sink', 'bowl', 'kitchen', 11.62, 1.6, 0.26, 0.26, 0.12, 0.94),
  dressed('mug-counter-1', 'mug', 'kitchen', 11.55, 3.0, 0.12, 0.12, 0.1, 0.94),
  dressed('mug-counter-2', 'mug', 'kitchen', 11.72, 3.12, 0.12, 0.12, 0.1, 0.94),
  dressed('herbs-counter', 'plant', 'kitchen', 11.66, 3.82, 0.24, 0.24, 0.32, 0.94),
  dressed('bin-kitchen', 'pedal-bin', 'kitchen', 11.6, 4.45, 0.32, 0.32, 0.48, 0),
  // The flat's bin bag, moved off the fridge mark to wait beside the bin.
  dressed('bin-bag-waiting', 'bin-bag', 'kitchen', 11.1, 4.55, 0.45, 0.45, 0.6, 0),
  dressed('bottle-table', 'bottle', 'living', 6.97, 2.9, 0.09, 0.09, 0.26, REST.cutFor.tableM),
  dressed('books-coffee', 'books', 'living', 3.95, 2.45, 0.3, 0.22, 0.09, REST.cutFor.coffeeTableM),
  dressed('laundry-basket', 'basket', 'living', 2.95, 4.35, 0.55, 0.4, 0.42, 0),
  dressed('poster-living', 'picture', 'living', 5.6, 0.05, 0.62, 0.03, 0.84, 1.3),
];

function dressed(
  id: string,
  kind: InteriorObjectDef['kind'],
  room: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  elevation: number,
): InteriorObjectDef {
  return {
    id,
    kind,
    room,
    x,
    z,
    width,
    depth,
    height,
    rotation: 0,
    solid: false,
    ...(elevation > 0 ? { elevation } : {}),
  };
}

export const KITCHEN_3AM: DirectedScene = {
  id: 'kitchen-3am',
  title: '3am: the last slice',
  scenarios: [1, 4, 3],
  seconds: 56,
  hour: 3,
  cast: [
    { id: 'freeloader', blocking: FREELOADER },
    { id: 'gymbro', blocking: GYM_BRO },
    { id: 'billpayer', blocking: BILL_PAYER },
  ],
  lines: LINES,
  doors: [{ objectId: 'fridge', opens: 6.7, shuts: 51.6 }],
  props: [
    { id: 'pizza-box', kind: 'pizza-box', at: [SLICE[0], 0.75, SLICE[1]], turn: 8 },
    {
      id: 'last-slice',
      kind: 'pizza-slice',
      at: [SLICE[0] + 0.02, 0.785, SLICE[1] + 0.03],
      turn: -20,
      takenAt: 39.3,
    },
  ],
  fridge: [
    'fresh-milk',
    'eggs-dozen',
    'salad-box',
    'yoghurt-pot',
    'block-cheese',
    'burger-box',
    'cola-bottle',
    'jam-jar',
    'hot-sauce',
    'fruit-cup',
    'butter-block',
    'energy-can',
    'orange-fizz',
    'water-bottle',
    'iced-tea',
    'fried-chicken-box',
    'noodle-bowl',
    'rice-plate',
    'tinned-beans',
    'leafy-greens',
    'lemon-pair',
    'red-tomato',
    'carrot-bunch',
    'strawberry-punnet',
    'malt-drink',
    'chocolate-bar',
    'fresh-juice',
  ],
  dressing: DRESSING,
  struck: ['bin-bag'],
  /* Tuesday on the worktop under the window, which is banned, watching the thief the whole time. */
  witness: { at: [11.25, 0.92, 0.36], clip: 'sit', watches: 'freeloader' },
  camera: [
    { t: 0, target: [8.8, 0.7, 2.9], azimuth: 24, pitch: 44, distance: 8.6 },
    { t: 5.5, target: [8.9, 0.85, 2.0], azimuth: 14, pitch: 34, distance: 5.2 },
    { t: 9.5, target: [8.85, 0.95, 1.8], azimuth: 14, pitch: 28, distance: 4.0 },
    { t: 13.5, target: [9.35, 0.95, 2.0], azimuth: 6, pitch: 30, distance: 4.9 },
    { t: 20, target: [9.4, 0.95, 2.0], azimuth: 10, pitch: 28, distance: 4.5 },
    // Push in on the founder's line, then tighter on the sauce: the evidence.
    { t: 23.6, target: [8.8, 1.0, 1.75], azimuth: 16, pitch: 24, distance: 3.0 },
    { t: 26.3, target: [9.05, 0.95, 1.8], azimuth: 14, pitch: 26, distance: 3.0 },
    { t: 28.6, target: [9.35, 0.95, 2.0], azimuth: 12, pitch: 29, distance: 4.6 },
    { t: 30.5, target: [7.7, 0.85, 3.0], azimuth: 4, pitch: 34, distance: 5.6 },
    { t: 34, target: [7.0, 0.95, 3.2], azimuth: 0, pitch: 28, distance: 4.6 },
    { t: 37.5, target: [7.0, 0.95, 3.2], azimuth: 2, pitch: 26, distance: 4.1 },
    { t: 41, target: [7.2, 0.95, 3.2], azimuth: 4, pitch: 29, distance: 4.6 },
    // Push in on "Your screen is off."
    { t: 43.4, target: [6.5, 1.0, 3.25], azimuth: 4, pitch: 24, distance: 3.3 },
    { t: 45.5, target: [8.6, 0.95, 2.85], azimuth: 20, pitch: 31, distance: 5.4 },
    { t: 50, target: [8.7, 0.95, 2.5], azimuth: 22, pitch: 32, distance: 5.6 },
    { t: 56, target: [8.4, 0.8, 2.8], azimuth: 28, pitch: 42, distance: 8.0 },
  ],
};
