/**
 * Work: where a raccoon earns, when, and for how much.
 *
 * Rent is 1200 Coins every seven days and a new tenant starts with 250, so
 * the week has to be worked. This file is the whole of that side of the
 * economy as numbers: the sites, the hours, the pay, and the paper a job
 * asks to see. The rules that read them are in `packages/sim/src/work`.
 *
 * Three things are deliberate and worth knowing before anybody retunes a
 * figure:
 *
 * - **Every site is a place that already exists.** A job is somewhere you
 *   walk to, so a shift points at an address from `city/places.ts` rather
 *   than inventing a building nobody can reach.
 * - **Odd jobs ask for no paperwork.** They are the floor under the economy:
 *   a broke raccoon with no papers always has a way to eat. They do not pay
 *   rent, and they are not meant to.
 * - **Pay is resolved from this data, server-side, and never travels on a
 *   message from a client.** A client says "I worked this shift"; what it
 *   was worth is worked out here. See `packages/sim/src/work/shifts.ts`.
 *
 * Amounts are integers in minor units, through `coins()`. There is no
 * currency symbol anywhere in this file and never may be.
 */

import { coins } from '../money.js';
import {
  CORNER_SHOP,
  CLOTHING_STALL,
  GROCER,
  HARDWARE_STALL,
  HOME_BLOCK,
  HOME_FLOOR,
  MARKET_BLOCK,
  MARKET_BUILDING,
  SEED_DISTRICT,
  SHOWROOM,
} from '../city/places.js';
import type { Permission } from '../profile/documents.js';

/**
 * The tuning every work rule reads.
 *
 * The shares are whole percentages on purpose: money is integers in minor
 * units, and a multiplier written as `0.7` is a float waiting to land on a
 * half Coin.
 */
export const WORK = {
  /** Minutes after the hour that still count as turning up on time. */
  lateGraceMinutes: 10,
  /** Past this many minutes the shift has gone to somebody else. */
  lateCutoffMinutes: 45,
  /** Share of the pay a late raccoon takes home. */
  latePayPct: 70,
  /** Share paid for a shift done badly, and for one done perfectly. */
  qualityFloorPct: 80,
  qualityCeilingPct: 120,
  /** Extra share at the site a raccoon is on the Roster for. */
  rosterBonusPct: 115,
  /** How many odd jobs one day holds. The floor, not a living. */
  oddJobsPerDay: 4,
  /** How many proper shifts one day holds, across every site. */
  shiftsPerDay: 2,
  /**
   * Share of the experience a run teaches when it is practice and not paid.
   * As many a day teach something as are paid; after that, nothing.
   */
  practiceXpPct: 50,
  /** How many days on a Roster one day of the purse pays and teaches. */
  rosterDaysPerDay: 1,
  /** Misses the Roster forgives before it lets you go. */
  missesAllowed: 2,
  /** Docked from a Roster day when its shift was missed. */
  missDockMinor: coins(40),
} as const;

/**
 * Standing at a site: what turning up over and over is worth.
 *
 * The founder's ask was a pay rise for a rung climbed, and the honest
 * version of that is the one every real job has — the people who know you
 * pay you more than the people who do not. Standing is counted per site,
 * not across the city, so it is a reason to go back to the same employer
 * rather than a number that rises whatever you do.
 *
 * The rise is whole percentage points on the same ladder every other share
 * uses, so a payslip still adds up to exactly what the Jar gains. Four
 * rungs at five shifts each: the top is twenty shifts at one site, which is
 * a fortnight of going back, and it pays a fifth more than the first day.
 */
export const STANDING = {
  /** Shifts at one site before the next rung. */
  shiftsPerRung: 5,
  /** Added to the pay share for each rung above the first. */
  risePctPerRung: 7,
  /**
   * What each rung is called, bottom first. A rung is a word the employer
   * would use, not a grade: nobody is told they are at level three.
   */
  rungs: ['New here', 'Known', 'Trusted', 'Old hand'] as const,
} as const;

/** The trades, which decide what the beats of a shift look like. */
export type WorkKindId = 'haul' | 'sort' | 'counter' | 'repair' | 'press' | 'floor';

export interface ShiftDef {
  readonly id: string;
  /** Three words at most: it is a row title. */
  readonly name: string;
  /** Twelve words at most, in the game's voice. */
  readonly line: string;
  /** The trade, which picks the beats. */
  readonly kind: WorkKindId;
  /** The address it happens at, from `city/places.ts`. */
  readonly placeId: string;
  /** The name of that place, for a row that cannot look it up. */
  readonly placeName: string;
  /** First and last hour the shift may be started, 0 to 24. */
  readonly opensHour: number;
  readonly closesHour: number;
  /** How long it takes, in sim minutes. */
  readonly minutes: number;
  /** What it pays before lateness, quality and the Roster. */
  readonly payMinor: number;
  /** Experience for finishing it, before quality. */
  readonly xp: number;
  /** A paper it cannot be taken without. */
  readonly needs?: Permission;
  /** A level it cannot be taken below. */
  readonly needsLevel?: number;
}

/**
 * The six shifts on Market Row.
 *
 * Pay sits between 160 and 260, which averages a little over 200: five
 * shifts in a week, turned up to on time, is 1000 Coins and most of a rent.
 * The unsocial hours pay the most, the quiet stall the least, and the one
 * that pays best also asks what level you are.
 */
export const SHIFTS: readonly ShiftDef[] = [
  {
    id: 'hall-porter',
    name: 'Hall porter',
    line: 'Crates off the vans before the hall opens.',
    kind: 'haul',
    placeId: MARKET_BUILDING,
    placeName: 'Market hall',
    opensHour: 6,
    closesHour: 12,
    minutes: 90,
    payMinor: coins(210),
    xp: 24,
    needs: 'take-a-job',
  },
  {
    id: 'crate-sort',
    name: 'Crate sorter',
    line: 'Good one here, soft one there, quickly.',
    kind: 'sort',
    placeId: GROCER,
    placeName: 'The Green Crate',
    opensHour: 12,
    closesHour: 18,
    minutes: 75,
    payMinor: coins(170),
    xp: 20,
    needs: 'take-a-job',
  },
  {
    id: 'night-counter',
    name: 'Night counter',
    line: 'The late shelf, the till, and odd company.',
    kind: 'counter',
    placeId: CORNER_SHOP,
    placeName: 'The Late Shelf',
    opensHour: 18,
    closesHour: 24,
    minutes: 90,
    payMinor: coins(240),
    xp: 26,
    needs: 'take-a-job',
  },
  {
    id: 'bench-repairs',
    name: 'Bench repairs',
    line: 'Whatever broke this morning, on one bench.',
    kind: 'repair',
    placeId: HARDWARE_STALL,
    placeName: 'Nail and Bucket',
    opensHour: 9,
    closesHour: 17,
    minutes: 60,
    payMinor: coins(180),
    xp: 18,
    needs: 'take-a-job',
  },
  {
    id: 'rail-and-press',
    name: 'Rail and press',
    line: 'Sort the rails, press the creases, keep quiet.',
    kind: 'press',
    placeId: CLOTHING_STALL,
    placeName: 'Second Thread',
    opensHour: 10,
    closesHour: 18,
    minutes: 60,
    payMinor: coins(160),
    xp: 16,
    needs: 'take-a-job',
  },
  {
    id: 'showroom-floor',
    name: 'Showroom floor',
    line: 'Lamps, sofas, and customers with opinions.',
    kind: 'floor',
    placeId: SHOWROOM,
    placeName: 'The Long Room',
    opensHour: 11,
    closesHour: 19,
    minutes: 90,
    payMinor: coins(260),
    xp: 30,
    needs: 'take-a-job',
    needsLevel: 3,
  },
];

export interface OddJobDef {
  readonly id: string;
  /** Three words at most. */
  readonly name: string;
  /** Twelve words at most. */
  readonly line: string;
  readonly placeId: string;
  readonly placeName: string;
  readonly minutes: number;
  readonly payMinor: number;
  readonly xp: number;
}

/**
 * The floor under the economy: small, always there, cash in hand.
 *
 * No paper, no hours, no interview. Four a day is 130 Coins at best, which
 * is 910 in a week — enough to eat on and short of one rent, which is the
 * whole point of a floor.
 */
export const ODD_JOBS: readonly OddJobDef[] = [
  {
    id: 'fetch-and-carry',
    name: 'Fetch and carry',
    line: 'The stall needs a thing from the other stall.',
    placeId: HARDWARE_STALL,
    placeName: 'Nail and Bucket',
    minutes: 20,
    payMinor: coins(40),
    xp: 6,
  },
  {
    id: 'carry-crates',
    name: 'Carry crates',
    line: 'Six crates, one trolley, nobody helping.',
    placeId: MARKET_BLOCK,
    placeName: 'The market block',
    minutes: 15,
    payMinor: coins(35),
    xp: 5,
  },
  {
    id: 'hand-out-cards',
    name: 'Hand out cards',
    line: 'Stand on the Row. Smile. Hold the stack.',
    placeId: SEED_DISTRICT,
    placeName: 'Market Row',
    minutes: 18,
    payMinor: coins(30),
    xp: 5,
  },
  {
    id: 'sweep-the-landing',
    name: 'Sweep the landing',
    line: 'Third floor. Somebody tracked the Row in.',
    placeId: HOME_FLOOR,
    placeName: 'Third floor',
    minutes: 12,
    payMinor: coins(25),
    xp: 4,
  },
  {
    id: 'shift-the-bins',
    name: 'Shift the bins',
    line: 'Out, round, back. Hold your breath.',
    placeId: HOME_BLOCK,
    placeName: 'The north block',
    minutes: 10,
    payMinor: coins(20),
    xp: 3,
  },
];

export interface RosterDef {
  readonly id: string;
  /** Three words at most. */
  readonly name: string;
  /** Twelve words at most: what signing on actually means. */
  readonly line: string;
  readonly placeId: string;
  readonly placeName: string;
  /** Paid for every day signed on, whether or not a shift was worked. */
  readonly dailyMinor: number;
  /** Experience for each day it pays. */
  readonly xp: number;
  /** The shift it expects you at. Missing that is what docks the pay. */
  readonly expectsShiftId: string;
  readonly needs?: Permission;
}

/**
 * Standing work: signed on, paid daily, planned rather than ground out.
 *
 * The Roster is the answer to rent day arriving while you were asleep. It
 * pays 90 a day — 630 over a lease week, a little over half the rent — for
 * being on the books, and it lifts the pay of its own site's shift by a
 * sixth. Miss that shift and the day is docked; miss it three times and the
 * Roster lets you go, which is said out loud and not in silence.
 */
export const ROSTERS: readonly RosterDef[] = [
  {
    id: 'hall-books',
    name: 'On the hall books',
    line: 'The hall keeps your name, and expects you mornings.',
    placeId: MARKET_BUILDING,
    placeName: 'Market hall',
    dailyMinor: coins(90),
    xp: 10,
    expectsShiftId: 'hall-porter',
    needs: 'take-a-job',
  },
  {
    id: 'shelf-books',
    name: 'On the shelf books',
    line: 'Nights, every night, and the keys at closing.',
    placeId: CORNER_SHOP,
    placeName: 'The Late Shelf',
    dailyMinor: coins(90),
    xp: 10,
    expectsShiftId: 'night-counter',
    needs: 'take-a-job',
  },
];

const SHIFTS_BY_ID = new Map(SHIFTS.map((shift) => [shift.id, shift]));
const ODD_BY_ID = new Map(ODD_JOBS.map((job) => [job.id, job]));
const ROSTERS_BY_ID = new Map(ROSTERS.map((roster) => [roster.id, roster]));

export function shiftById(id: string): ShiftDef | undefined {
  return SHIFTS_BY_ID.get(id);
}

export function oddJobById(id: string): OddJobDef | undefined {
  return ODD_BY_ID.get(id);
}

export function rosterById(id: string): RosterDef | undefined {
  return ROSTERS_BY_ID.get(id);
}

/** Every shift at one address: what a site offers when you stand in it. */
export function shiftsAt(placeId: string): readonly ShiftDef[] {
  return SHIFTS.filter((shift) => shift.placeId === placeId);
}
