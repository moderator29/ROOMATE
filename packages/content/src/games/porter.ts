/**
 * The hall porter's shift, as a game: a flatmate up in the van lobs crates,
 * and the porter runs under them and carries the lot in one go.
 *
 * Every number the rules in `packages/sim/src/games/porter.ts` run on, and
 * every word a player reads. Lengths are metres, times are sim ticks at 60 a
 * second unless they say otherwise.
 */

import type { BeatGrade } from '../work/beats.js';

/** What comes out of a van. The duck is not on the docket. */
export type PorterLoad = 'apples' | 'lemons' | 'bread' | 'eggs' | 'bricks' | 'duck';

export interface PorterLoadDef {
  /** Metres from its foot to the foot of whatever lands on it. */
  readonly height: number;
  /** How hard an off-centre one pulls the tower over. */
  readonly weight: number;
}

export const PORTER_LOADS: Readonly<Record<PorterLoad, PorterLoadDef>> = {
  apples: { height: 0.26, weight: 1 },
  lemons: { height: 0.26, weight: 1 },
  bread: { height: 0.26, weight: 0.6 },
  eggs: { height: 0.2, weight: 0.7 },
  bricks: { height: 0.24, weight: 1.8 },
  duck: { height: 0.24, weight: 0.1 },
};

export interface PorterVan {
  /** What is on it, bar the duck. Shuffled by the seed. */
  readonly load: readonly Exclude<PorterLoad, 'duck'>[];
  /** Ticks between one throw and the next. */
  readonly every: number;
  /** The furthest one crate lands from the one before it, metres. */
  readonly spread: number;
}

export const PORTER = {
  /** How far each way the porter can go, metres. */
  reach: 1.15,
  /** How he chases the thumb: a damped pull, and the fastest he can run. */
  pull: 90,
  drag: 17,
  topSpeed: 3.4,
  /** The board on his head that carries the lot, metres off the floor. */
  trayHeight: 1.52,
  /** Half a crate's width: past this share of it a crate slides off. */
  halfWidth: 0.31,
  catchShare: 0.92,
  /** Closer than this is dead centre: it sits square and builds the run. */
  centred: 0.075,
  /** Eggs caught further out than this are breakfast. */
  eggCrack: 0.17,
  /** The arc of a throw: from the van's bed, up, and down to the floor. */
  throwFrom: { x: 0, y: 1.9 },
  gravity: 9,
  flightTicks: 102,
  /** The share of the flight in which it moves across; after that it drops straight. */
  crossShare: 0.62,
  /** The tower: a stack that wants to stand up, less so the taller it is. */
  sway: {
    stiff: 18,
    stiffLostEach: 1.9,
    leastStiff: 3.5,
    damping: 2.1,
    /** How hard an off-centre load pulls, and how hard a sudden run throws it. */
    pull: 22,
    shove: 0.26,
    /** Sideways metres for each metre up at which the lot goes. */
    limit: 0.36,
    /** Crates that stay in his paws when the rest go. */
    keeps: 2,
  },
  firstThrowTicks: 70,
  /** After the last throw lands: he puts the tower down and the next van backs in. */
  unloadTicks: 130,
  vans: [
    { load: ['apples', 'lemons', 'bread', 'apples', 'eggs'], every: 126, spread: 0.9 },
    {
      load: ['bricks', 'eggs', 'lemons', 'apples', 'bread', 'lemons'],
      every: 108,
      spread: 1.25,
    },
    {
      load: ['bricks', 'apples', 'eggs', 'bread', 'bricks', 'lemons', 'eggs'],
      every: 92,
      spread: 1.6,
    },
  ] satisfies readonly PorterVan[],
  points: { crate: 10, centred: 5, bestRun: 4, duck: 30 },
  /** Share of a van's crates still in his paws for each grade. */
  grades: { good: 0.8, fine: 0.5 },
} as const;

/** Who has something to say about it: the one who throws, and the one who counts. */
export interface PorterSaid {
  readonly who: 'flatmate' | 'keeper';
  readonly line: string;
}

/** Said after each van, by how it went, and when the tower goes. A van gets one, never a stream. */
export const PORTER_SAID: Readonly<Record<BeatGrade | 'toppled', readonly PorterSaid[]>> = {
  good: [
    { who: 'keeper', line: 'All there. I counted twice.' },
    { who: 'flatmate', line: 'Show-off.' },
    { who: 'keeper', line: 'Nobody will believe you.' },
  ],
  fine: [
    { who: 'flatmate', line: 'Most is fine.' },
    { who: 'keeper', line: 'The floor had some too.' },
    { who: 'flatmate', line: 'Close enough for a market.' },
  ],
  poor: [
    { who: 'flatmate', line: 'The pigeons say thanks.' },
    { who: 'keeper', line: 'That was somebody’s lunch.' },
    { who: 'flatmate', line: 'We never speak of this.' },
  ],
  toppled: [
    { who: 'flatmate', line: 'I threw it perfectly.' },
    { who: 'keeper', line: 'I had just swept.' },
    { who: 'flatmate', line: 'Two trips, then.' },
  ],
};

export const PORTER_COPY = {
  screen: {
    paused: 'Vans can wait',
    finish: 'See the payslip',
    how: 'Drag to run. Catch everything.',
    howKeys: 'Arrow keys to run. Catch everything.',
    start: 'Open the van',
    loading: 'The van is backing in',
    broken: 'The van would not start',
    instead: 'Work it on paper',
  },
  wage: 'Same wage, however it went.',
  practice: 'This one is for the number.',
  /** The first run of a day is thrown from its number, so flatmates can compare. The next is fresh. */
  today: 'Day {day}’s vans. Same for everyone.',
  van: 'Van {n} of {count}',
  centred: 'Dead centre',
  cracked: 'Omelette',
  dropped: 'Gone',
  duck: 'Duck on top',
  resultGood: 'One trip, every time',
  resultFine: 'Carried, mostly',
  resultPoor: 'The floor is well fed',
  carried: 'Crates carried',
  ducks: 'Ducks on top',
  run: 'Best run, dead centre',
  points: 'Points',
} as const;
