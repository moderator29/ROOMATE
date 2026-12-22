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
  ticksPerSecond: 60,
  /** The thumb is read once in this many ticks, so a whole run is a short list. */
  inputEvery: 3,
  /** The thumb's place is a whole number from minus this to this. */
  inputSteps: 100,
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
    damping: 2.6,
    /** How hard an off-centre load pulls, and how hard a sudden run throws it. */
    pull: 8.5,
    shove: 0.1,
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

/** What each van says back, by how it went. */
export const PORTER_LINES: Readonly<Record<BeatGrade, readonly string[]>> = {
  good: ['One trip. The keeper nearly smiled.', 'All of it. Show-off.', 'Nobody will believe you.'],
  fine: ['Most of it. Most is fine.', 'The floor had some too.', 'Close enough for a market.'],
  poor: ['The pigeons send their thanks.', 'That was somebody’s lunch.', 'We never speak of this.'],
};

export const PORTER_COPY = {
  how: 'Drag to run. Catch everything.',
  howKeys: 'Arrow keys to run. Catch everything.',
  start: 'Open the van',
  again: 'Go again',
  wage: 'Same wage, however it went.',
  practice: 'Just for the number. The wage is earned.',
  finish: 'See the payslip',
  leave: 'Walk out',
  carryOn: 'Carry on',
  paused: 'Vans can wait',
  pause: 'Pause',
  van: 'Van {n} of {count}',
  centred: 'Dead centre',
  cracked: 'Omelette',
  dropped: 'Gone',
  toppled: 'Timber',
  duck: 'Duck on top',
  resultGood: 'One trip, every time',
  resultFine: 'Carried, mostly',
  resultPoor: 'The floor is well fed',
  carried: 'Crates carried',
  ducks: 'Ducks on top',
  run: 'Best run, dead centre',
  points: 'Points',
  best: 'Your best',
  newBest: 'New best',
  loading: 'The van is backing in',
  broken: 'The van would not start',
  onPaper: 'Work it on paper',
} as const;
