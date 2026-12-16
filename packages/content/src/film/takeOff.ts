/**
 * Pitch film 3, "Take Off" (`docs/pitch/THREE-FILMS.md`, Lane E): travel
 * and holiday, from the overstuffed suitcase in Flat 3B to the snow at
 * Number 14 again, by car, airport, airliner and the coast at Gull Point.
 *
 * Everything the film shows is worked out from the frame number, so any
 * stretch of it can be rendered on its own and the pieces join cleanly
 * (`tools/film3/render.ts`). This file is the script: the sets the page
 * mounts, the shots inside them, the location titles, the voiced lines
 * and the comedy library scenarios each beat plays. The blocking of each
 * set, being choreography, lives beside the set in the client
 * (`apps/client/src/film3/`).
 */

import { TAKE_OFF_TAKES } from './takeOffTakes.js';

/** Frames a second, for capture and sound. */
export const TAKE_OFF_FPS = 30;

/** The five raccoons with a voice (`docs/pitch/VOICES.md`). */
export type VoicedRaccoon = 'freeloader' | 'gymbro' | 'billpayer' | 'boss' | 'nightowl';

/**
 * A set is one mounted scene. Its state starts fresh when it mounts, so a
 * render that begins at a set's first frame needs no warm-up, and one that
 * begins inside a set steps from the set's start to get there.
 */
export type TakeOffSetId =
  | 'motto'
  | 'flat'
  | 'kerb'
  | 'drive'
  | 'airfield'
  | 'terminal'
  | 'cabin'
  | 'takeoff'
  | 'train'
  | 'coast'
  | 'homeward'
  | 'snow'
  | 'endcard';

export interface TakeOffSet {
  readonly id: TakeOffSetId;
  /** Seconds into the film. */
  readonly from: number;
  readonly to: number;
}

/** The order and length of the sets: contiguous, from 0 to `TAKE_OFF_SECONDS`. */
export const TAKE_OFF_SETS: readonly TakeOffSet[] = [
  { id: 'motto', from: 0, to: 6 },
  { id: 'flat', from: 6, to: 26 },
  { id: 'kerb', from: 26, to: 41.2 },
  { id: 'drive', from: 41.2, to: 59.2 },
  { id: 'airfield', from: 59.2, to: 66.2 },
  { id: 'terminal', from: 66.2, to: 101.2 },
  { id: 'cabin', from: 101.2, to: 113 },
  { id: 'takeoff', from: 113, to: 123.2 },
  { id: 'train', from: 123.2, to: 137.2 },
  { id: 'coast', from: 137.2, to: 175.2 },
  { id: 'homeward', from: 175.2, to: 180.2 },
  { id: 'snow', from: 180.2, to: 192.6 },
  { id: 'endcard', from: 192.6, to: 198.6 },
];

export const TAKE_OFF_SECONDS = 198.6;

/** A location title in the game's own interface, over the first seconds of a place. */
export interface TakeOffTitle {
  readonly at: number;
  readonly seconds: number;
  /** The place, large. */
  readonly place: string;
  /** A short second line: the time, the weather, the gate. */
  readonly detail: string;
}

export const TAKE_OFF_TITLES: readonly TakeOffTitle[] = [
  { at: 6.6, seconds: 3.4, place: 'Flat 3B', detail: '07:02 · Departure day' },
  { at: 26.4, seconds: 3.2, place: 'Number 14', detail: 'Minus 4 · Snow' },
  { at: 60.2, seconds: 4.4, place: 'Riverside International', detail: 'Departures' },
  { at: 101.6, seconds: 3.2, place: 'Flight 3B', detail: 'Seat 15A · Window' },
  { at: 138.2, seconds: 4.6, place: 'Gull Point', detail: '31° · Sunny' },
  { at: 180.6, seconds: 3.2, place: 'Number 14', detail: 'Minus 6 · Welcome home' },
];

/**
 * A spoken line, in the table format of `docs/pitch/VOICE-OVER-SCRIPT.md`.
 * `docs/pitch/VO-film3.md` is the same table, for the voice lane.
 */
export interface TakeOffLine {
  readonly id: string;
  /** Seconds into the film the line starts. */
  readonly at: number;
  readonly who: VoicedRaccoon;
  readonly text: string;
  readonly delivery: string;
  /** Longest the take may run, seconds, before the next beat. */
  readonly maxSeconds: number;
}

export const TAKE_OFF_LINES: readonly TakeOffLine[] = [
  {
    id: 'F3-01',
    at: 9.6,
    who: 'billpayer',
    text: 'It is a four-day trip. Pack light.',
    delivery: 'Tired, reading the list',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-02',
    at: 12.4,
    who: 'freeloader',
    text: 'I am packing light. I left the fridge.',
    delivery: 'Proud, a toaster in his arms',
    maxSeconds: 2.6,
  },
  {
    id: 'F3-03',
    at: 15.4,
    who: 'gymbro',
    text: 'Step aside. This is a job for legs.',
    delivery: 'Heroic, cracking his knuckles',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-04',
    at: 19.6,
    who: 'gymbro',
    text: 'Leg day. Finally useful.',
    delivery: 'Straining, then triumphant',
    maxSeconds: 2,
  },
  {
    id: 'F3-05',
    at: 22.0,
    who: 'nightowl',
    text: 'Is that the toaster?',
    delivery: 'Squinting at the zip, suspicious',
    maxSeconds: 1.6,
  },
  {
    id: 'F3-06',
    at: 23.8,
    who: 'freeloader',
    text: 'Holiday toast is a human right.',
    delivery: 'Deadpan, hand on heart',
    maxSeconds: 2,
  },
  {
    id: 'F3-07',
    at: 27.6,
    who: 'boss',
    text: 'Everybody in! The plane will not wait.',
    delivery: 'Big, cheerful, clapping twice',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-08',
    at: 31.4,
    who: 'billpayer',
    text: 'Three seats. Five raccoons. Great maths.',
    delivery: 'Squashed against the glass',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-09',
    at: 35.0,
    who: 'freeloader',
    text: 'Tail. Tail! Tail in the door!',
    delivery: 'Rising panic, three steps up',
    maxSeconds: 2,
  },
  {
    id: 'F3-10',
    at: 37.45,
    who: 'boss',
    text: 'Nobody panic. Tails grow back.',
    delivery: 'Calm, sunglasses on, wrong',
    maxSeconds: 1.8,
  },
  {
    id: 'F3-11',
    at: 40.0,
    who: 'billpayer',
    text: 'They do not.',
    delivery: 'Flat',
    maxSeconds: 0.8,
  },
  {
    id: 'F3-12',
    at: 45.4,
    who: 'nightowl',
    text: 'Turn left. No, my other left.',
    delivery: 'Chatty back-seat driver, pointing',
    maxSeconds: 2.2,
  },
  {
    id: 'F3-13',
    at: 49.8,
    who: 'boss',
    text: 'I do not need the map. I am the map.',
    delivery: 'Pompous, eyes on the road',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-14',
    at: 53.32,
    who: 'billpayer',
    text: 'We have passed that bakery three times.',
    delivery: 'Dry, counting on his fingers',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-15',
    at: 56.2,
    who: 'gymbro',
    text: 'Faster! I can carry the car from here!',
    delivery: 'Pumped, slapping the seat',
    maxSeconds: 2.2,
  },
  {
    id: 'F3-16',
    at: 68.2,
    who: 'boss',
    text: 'Passports, everybody! Up in the air!',
    delivery: 'Tour-guide voice',
    maxSeconds: 2,
  },
  {
    id: 'F3-17',
    at: 70.8,
    who: 'freeloader',
    text: 'Define passport.',
    delivery: 'Patting his pockets, slow',
    maxSeconds: 1.4,
  },
  {
    id: 'F3-18',
    at: 74.6,
    who: 'billpayer',
    text: 'Thirty-two kilos. For four days.',
    delivery: 'Staring at the scale',
    maxSeconds: 2,
  },
  {
    id: 'F3-19',
    at: 78.0,
    who: 'freeloader',
    text: 'The toaster gets anxious alone.',
    delivery: 'Hugging the suitcase',
    maxSeconds: 2,
  },
  {
    id: 'F3-20',
    at: 81.0,
    who: 'gymbro',
    text: 'Is that my protein bar?',
    delivery: 'Betrayed, at the X-ray screen',
    maxSeconds: 1.8,
  },
  {
    id: 'F3-21',
    at: 83.2,
    who: 'freeloader',
    text: 'It was a security risk. I handled it.',
    delivery: 'Mouth full, very official',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-22',
    at: 88.6,
    who: 'nightowl',
    text: 'And then the pigeon said… five more minutes…',
    delivery: 'Talking in his sleep, a storyteller even now',
    maxSeconds: 2.6,
  },
  {
    id: 'F3-23',
    at: 92.26,
    who: 'boss',
    text: 'He stayed up all night planning this nap.',
    delivery: 'To the camera, proud of him',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-24',
    at: 96.8,
    who: 'gymbro',
    text: 'Window seat. I called it in March.',
    delivery: 'Ducking into the door, smug',
    maxSeconds: 2.2,
  },
  {
    id: 'F3-25',
    at: 102.8,
    who: 'freeloader',
    text: 'The armrest is mine. I sat on it first.',
    delivery: 'Elbow out, unbothered',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-26',
    at: 105.78,
    who: 'gymbro',
    text: 'Armrests belong to the shoulders. Science.',
    delivery: 'Flexing, very sure',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-27',
    at: 108.95,
    who: 'billpayer',
    text: 'Blind down. I am sleeping.',
    delivery: 'Eyes shut, pulling it down',
    maxSeconds: 1.8,
  },
  {
    id: 'F3-28',
    at: 111.01,
    who: 'nightowl',
    text: 'Blind up. I am narrating.',
    delivery: 'Bright, pushing it up',
    maxSeconds: 1.8,
  },
  {
    id: 'F3-29',
    at: 115.6,
    who: 'boss',
    text: 'Ladies and gentleraccoons, we have lift-off!',
    delivery: 'Captain voice, both arms up',
    maxSeconds: 2.6,
  },
  {
    id: 'F3-30',
    at: 145.4,
    who: 'billpayer',
    text: 'That is my towel zone. There are borders.',
    delivery: 'Pointing at the sand, dry',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-31',
    at: 148.55,
    who: 'gymbro',
    text: 'This towel has been here since six.',
    delivery: 'Hands on hips, defending',
    maxSeconds: 2,
  },
  {
    id: 'F3-32',
    at: 152.8,
    who: 'nightowl',
    text: 'Photo four hundred and twelve. The sand. Again.',
    delivery: 'Whispering like a nature film',
    maxSeconds: 2.8,
  },
  {
    id: 'F3-33',
    at: 159.4,
    who: 'boss',
    text: 'Sea air. No chores. This is the life.',
    delivery: 'Arm out of the tram window, blissful',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-34',
    at: 166.2,
    who: 'gymbro',
    text: 'Bro. You are a tomato.',
    delivery: 'Pointing, trying not to laugh',
    maxSeconds: 1.8,
  },
  {
    id: 'F3-35',
    at: 168.52,
    who: 'freeloader',
    text: 'It is a tan. A very keen tan.',
    delivery: 'Sunglasses on, wincing',
    maxSeconds: 2,
  },
  {
    id: 'F3-36',
    at: 176.2,
    who: 'freeloader',
    text: 'Do not touch the arm. Or the face. Or me.',
    delivery: 'Stiff in the seat, hissing',
    maxSeconds: 2.4,
  },
  {
    id: 'F3-37',
    at: 183.0,
    who: 'freeloader',
    text: 'Snow. Nature’s after-sun.',
    delivery: 'Falling backwards into it, blissful',
    maxSeconds: 1.8,
  },
  {
    id: 'F3-38',
    at: 185.8,
    who: 'billpayer',
    text: 'Same time next year?',
    delivery: 'Almost smiling',
    maxSeconds: 1.4,
  },
  {
    id: 'F3-39',
    at: 187.6,
    who: 'boss',
    text: 'Next year, we pack the toaster first.',
    delivery: 'Arm round everybody',
    maxSeconds: 2.4,
  },
];

/** The comedy library scenarios the film plays, by number (`docs/founder/COMEDY-LIBRARY.md`). */
export const TAKE_OFF_SCENARIOS: readonly { readonly number: number; readonly beat: string }[] = [
  { number: 109, beat: 'The overpacked suitcase: the toaster goes in, the Gym Bro sits on it.' },
  { number: 115, beat: 'The lost tourist: the Boss refuses the map, the satnav gives up.' },
  { number: 110, beat: 'The airport panic: "Define passport."' },
  { number: 1, beat: 'The kitchen thief, at security: the Gym Bro’s protein bar on the X-ray.' },
  { number: 125, beat: 'The unexpected power nap: the Night Owl asleep across three gate seats.' },
  { number: 114, beat: 'The hotel bed argument, as the armrest fight and the towel turf war.' },
  { number: 112, beat: 'The holiday photographer: photo four hundred and twelve of the sand.' },
];

/** The set a moment of the film belongs to. */
export function takeOffSetAt(seconds: number): TakeOffSet {
  const found = TAKE_OFF_SETS.find((s) => seconds >= s.from && seconds < s.to);
  const last = TAKE_OFF_SETS[TAKE_OFF_SETS.length - 1];
  if (found !== undefined) return found;
  if (last === undefined) throw new Error('The film has no sets.');
  return last;
}

/**
 * How long each voiced take really runs, seconds (`takeOffTakes.ts`, written
 * from Lane C's measured takes). A line's bubble is on screen for exactly
 * its take; a line with no take yet falls back to its `maxSeconds`.
 */
export const TAKE_OFF_TAKE_SECONDS = TAKE_OFF_TAKES;

/** Seconds a line is on screen: its recorded take, or its slot until there is one. */
export function takeOffLineSeconds(line: TakeOffLine): number {
  return TAKE_OFF_TAKE_SECONDS[line.id] ?? line.maxSeconds;
}
