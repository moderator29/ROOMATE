/**
 * Cooking, as a game: chop on the beat while the pan is already on, stir so
 * nothing sits still, and say when it is done. One thumb does all of it, so
 * a cut is a stir he did not make.
 *
 * Every number the rules in `packages/sim/src/games/cooking.ts` run on, and
 * every word a player reads. Lengths on the board are in perfect slices,
 * places in the pan are in hundredths of its radius, and times are sim ticks
 * at 60 a second.
 *
 * How well it goes is only ever for show. What the food gives, and what it
 * used up, is the larder's (`packages/sim/src/larder/cooking.ts`) and is the
 * same for the best cook and the worst.
 */

import type { FoodTag } from '../larder/food.js';

/** What most went wrong with a plate, if anything did. */
export type CookFault = 'burnt' | 'raw' | 'floor' | 'lumps';

export const COOKING = {
  ticksPerSecond: 60,
  /** The spoon's place is read once in this many ticks. */
  inputEvery: 3,
  /** The thumb's place each way is a whole number from minus this to this. */
  inputSteps: 100,
  chop: {
    /** What is worth a knife. Rice, oil and tea go in as they are. */
    tags: ['veg', 'protein', 'flavour', 'sweet'] satisfies readonly FoodTag[],
    /** Loads on the board. One thing on its own is cut in two loads, so the pan is always on. */
    leastLoads: 2,
    mostLoads: 3,
    /** The slices the whole board aims for, and the least and most in one load. */
    slices: 16,
    leastSlices: 5,
    mostSlices: 6,
    /** Ticks a slice takes to pass the knife, load by load. */
    beatTicks: [38, 36, 33],
    /** Ticks before a load reaches the knife. After the first, that is the time to stir. */
    leadTicks: [60, 150, 140],
    /** Nearer than this to a whole slice is even, and builds the run. */
    even: 0.17,
    /** Bigger than this is a lump, and it shows. */
    lump: 1.6,
    /** A second tap this soon after a cut hits the board and nothing else. */
    tooSoon: 0.15,
    /** This near the end, what is under the knife is his paw. */
    pawShare: 0.35,
  },
  pan: {
    /** What is cut slides in over this long. */
    tipInTicks: 40,
    /** How fast each load browns: the hard things go in first, so all can be golden at once. */
    quick: [1, 1.5, 2.3],
    /** Radius of a perfect slice, and of the spoon's reach round itself. */
    pieceRadius: 13,
    spoonRadius: 27,
    /** How far out the spoon can go, and the fastest it can, a tick. */
    spoonReach: 88,
    spoonSpeed: 9,
    /** How much of the spoon's speed a touched piece takes, and keeps, a tick. */
    grab: 0.34,
    slide: 0.9,
    /** A piece going over the edge faster than this is gone. */
    overSpeed: 1.45,
    /** The hottest place: the hob has never been level. */
    hot: { x: 34, y: -22 },
    /** Share of the heat left far from it, and how far that is. */
    coolest: 0.1,
    coolFrom: 130,
    /** Browning a tick for a perfect slice stuck on the hottest place. */
    brown: 0.0019,
    /** Slower than this is sitting still. */
    stillSpeed: 0.35,
    /** Turned over by the spoon, it takes this heat wherever it is, until it has sat this long. */
    turnedHeat: 0.34,
    catchTicks: 100,
    /** A flatmate turns the gas up to help. */
    help: { fromTick: 330, spreadTicks: 240, lastsTicks: 200, heat: 2 },
    /** Longest it can go on after the board is empty: then somebody takes it off him. */
    mostTicks: 2400,
    /** "Plate it" is offered this long after the last of it went in. */
    plateAfterTicks: 90,
  },
  /** How brown: 1 is golden all the way through. */
  done: { golden: 0.7, burnt: 1.4, smoke: 2.1 },
  /** Share of the food, by weight, that came out golden for each grade. */
  grades: { good: 0.72, fine: 0.47 },
  /** How much more a flatmate notices one fault than another: smoke before pallor. */
  notices: { burnt: 1.6, floor: 1.5, lumps: 1.5, raw: 1 } satisfies Record<CookFault, number>,
} as const;

/** What a flatmate says of the plate. They eat it either way. */
export const COOKING_LINES: Readonly<Record<CookFault | 'good', readonly string[]>> = {
  good: [
    'Who are you, and where is our cook?',
    'Nobody speak. Eat.',
    'I would pay for this. I will not.',
  ],
  burnt: [
    'Is it food or is it evidence?',
    'Crunchy. It was soup.',
    'The smoke alarm asked for seconds.',
  ],
  raw: ['This one is still growing.', 'Cold in the middle. Like you.', 'It waved at me.'],
  floor: [
    'The floor ate first, then.',
    'I had mine off the skirting board.',
    'The good bits are under the fridge.',
  ],
  lumps: [
    'One slice. It is the whole one.',
    'I need a bigger mouth.',
    'You met a knife once, I heard.',
  ],
};

export const COOKING_COPY = {
  how: 'Tap to chop. Circle to stir.',
  howCold: 'Tap to chop.',
  start: 'Light the gas',
  startCold: 'Start chopping',
  plate: 'Plate it',
  pause: 'Pause',
  paused: 'It will not burn. Much.',
  carryOn: 'Carry on',
  leave: 'Let them finish it',
  loading: 'Finding the big pan',
  broken: 'The gas will not light',
  onPaper: 'Cook it the quiet way',
  even: 'Even',
  board: 'That was the board',
  paw: 'That was a paw',
  over: 'Gone',
  burnt: 'Black',
  gas: 'More heat, chef',
  smoke: 'Smoke',
  resultGood: 'Look at that',
  resultFine: 'It is dinner',
  resultPoor: 'Dinner, technically',
  golden: 'Golden',
  cutRight: 'Cut right',
  pale: 'Pale',
  lumpy: 'Too big',
  charcoal: 'Charcoal',
  floor: 'Over the side',
  same: 'It fills him just the same.',
  practice: 'Just for fun. Nothing used up.',
  done: 'Serve it',
  enough: 'Enough',
  again: 'Go again',
} as const;
