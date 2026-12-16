/**
 * What the people you live with make of you.
 *
 * The Friends screen used to be a count of open flats and an empty state.
 * A flat share is the game, so the screen now shows the three raccoons you
 * live with, where each of them stands with you, and what moves it — all of
 * it scored from the days already played.
 *
 * Nothing here is hardwired to three roommates. A bond is scored from counts
 * and a `kind`, so the neighbours in `docs/global/12-WORLD-AREAS.md` — the
 * landing, the bin store, the parcel nobody owns — join the same table by
 * adding entries, not by rewriting this file.
 */

import type { CharacterId } from './characters.js';
import type { GoalId } from './roommates.js';
import { ECONOMY } from './economy.js';

/** Who a bond can be with. Roommates share a sink; neighbours share a wall. */
export type FolkKind = 'roommate' | 'neighbour';

export type BondBandId = 'cold' | 'wary' | 'civil' | 'warm' | 'thick';

export interface BondBandDef {
  readonly id: BondBandId;
  /** One or two words. It sits in a badge. */
  readonly name: string;
  /** Lowest bond, out of 100, that reads as this band. */
  readonly atLeast: number;
  /** What this band feels like from the other side. Twelve words or fewer. */
  readonly line: string;
}

/** Five bands, coldest first. Everybody starts civil and earns the rest. */
export const BOND_BANDS: readonly BondBandDef[] = [
  {
    id: 'cold',
    name: 'Cold',
    atLeast: 0,
    line: 'He steps over you on the way to the kettle.',
  },
  {
    id: 'wary',
    name: 'Wary',
    atLeast: 25,
    line: 'He is counting your mugs. Quietly, but he is counting.',
  },
  {
    id: 'civil',
    name: 'Civil',
    atLeast: 45,
    line: 'Nods in the corridor. Would not lend you money.',
  },
  {
    id: 'warm',
    name: 'Warm',
    atLeast: 65,
    line: 'Saves you the last of the good coffee. Sometimes.',
  },
  {
    id: 'thick',
    name: 'Thick as thieves',
    atLeast: 85,
    line: 'Would lie to the landlord for you. Has done.',
  },
];

/**
 * How a bond is worked out.
 *
 * Everybody starts in the middle of civil: moving in is not an insult. From
 * there it is the flat's own counters that move it, and every one of them is
 * something the recap already stores.
 */
export const BOND = {
  /** Where a bond sits before a single day has been played. */
  base: 50,
  /** Added per chore you averaged a day, at the rate they care about mess. */
  perChorePerDay: 7,
  /** Chores a day past which nobody is more impressed. */
  choreCeiling: 4,
  /**
   * Added or taken off for the state of the flat, scaled by how much this
   * one cares: the full swing between a spotless flat and a grim one.
   */
  cleanlinessSwing: 26,
  /** Taken off per snack of theirs you have eaten. */
  perSnackStolen: 4,
  /** Added for simply being around, per day shared, up to the cap below. */
  perDayShared: 1,
  familiarityCap: 6,
  /** A neighbour never knows you as well as the raccoon in the next bed. */
  neighbourReach: 0.6,
  /** Added per ask of theirs you paid. */
  perAskPaid: 3,
  /** Taken off per ask of theirs you turned down or let lapse. */
  perAskTurnedDown: 2,
} as const;

/** What a bond is scored from. Counts out of the day recaps, never guesses. */
export interface BondInput {
  readonly kind: FolkKind;
  /** Days this one was in the flat while the player played it. */
  readonly daysShared: number;
  /** Chores the player finished over those days. */
  readonly choresDone: number;
  /** How clean the flat was left, averaged over those days, 0 to 100. */
  readonly cleanliness: number;
  /** How much this one minds a mess, 0 to 1. */
  readonly tidiness: number;
  /** Snacks of theirs the player has taken. */
  readonly snacksStolen: number;
  /** Their asks for money the player paid. Left out, none. */
  readonly asksPaid?: number;
  /** Their asks the player turned down or let lapse. Left out, none. */
  readonly asksTurnedDown?: number;
}

/**
 * A bond out of 100.
 *
 * Chores and a clean flat win people over, slowly; eating their food costs
 * more than one chore pays. A raccoon who minds a mess swings further on the
 * state of the flat than one who does not, which is what makes the three of
 * them feel like three people rather than one meter drawn three times.
 */
export function bondScore(input: BondInput): number {
  const asks =
    (input.asksPaid ?? 0) * BOND.perAskPaid - (input.asksTurnedDown ?? 0) * BOND.perAskTurnedDown;
  if (input.daysShared <= 0) return Math.round(Math.min(100, Math.max(0, BOND.base + asks)));
  const perDay = Math.min(BOND.choreCeiling, input.choresDone / input.daysShared);
  const care = 0.5 + input.tidiness / 2;
  const clean =
    ((input.cleanliness - ECONOMY.messyBelow) / ECONOMY.cleanlinessMax) *
    BOND.cleanlinessSwing *
    (0.5 + input.tidiness);
  const familiarity = Math.min(BOND.familiarityCap, input.daysShared * BOND.perDayShared);
  const raw =
    BOND.base +
    perDay * BOND.perChorePerDay * care +
    clean +
    familiarity -
    input.snacksStolen * BOND.perSnackStolen +
    asks;
  const reach = input.kind === 'neighbour' ? BOND.neighbourReach : 1;
  const pulled = BOND.base + (raw - BOND.base) * reach;
  return Math.round(Math.min(100, Math.max(0, pulled)));
}

/** The band a bond reads as. Never undefined: the first band starts at 0. */
export function bandFor(bond: number): BondBandDef {
  let found = BOND_BANDS[0];
  if (found === undefined) throw new Error('No bond bands are defined.');
  for (const band of BOND_BANDS) {
    if (bond >= band.atLeast) found = band;
  }
  return found;
}

/** The band above, or null at the top. */
export function nextBand(bond: number): BondBandDef | null {
  return BOND_BANDS.find((band) => band.atLeast > bond) ?? null;
}

/** One thing that moves a bond, in the player's words. */
export interface BondMoverDef {
  readonly id: string;
  /** Three or four words. It labels a row. */
  readonly label: string;
  /** Which way it pulls. */
  readonly direction: 'up' | 'down';
}

/** What wins them over, and what costs you. Same rules for everybody. */
export const BOND_MOVERS: readonly BondMoverDef[] = [
  { id: 'chores', label: 'Doing the chores nobody claimed', direction: 'up' },
  { id: 'clean', label: 'Leaving the flat better than you found it', direction: 'up' },
  { id: 'time', label: 'Being around. Days count for something', direction: 'up' },
  { id: 'snacks', label: 'Eating their food. They always know', direction: 'down' },
  { id: 'mess', label: 'Letting the sink win', direction: 'down' },
];

/**
 * What this one notices first, by the goal he cares about most.
 *
 * Read off the roommate's own weights in `roommates.ts`, so a tuning change
 * there changes what the screen says about him.
 */
export const BOND_FOCUS: Readonly<Record<GoalId, string>> = {
  tidy: 'Notices every mug you leave out. Every one.',
  work: 'Respects anybody who earns. Rent is a love language.',
  fun: 'Wants somebody to waste an evening with.',
  social: 'Keeps the flat talking. Hates a silent kitchen.',
  eat: 'Lives for dinner. Yours included.',
  sleep: 'Needs his sleep and will say so at midnight.',
  wash: 'Keeps himself tidy even when the flat is not.',
};

/** The goal a set of weights cares about most. */
export function strongestGoal(weights: Readonly<Record<GoalId, number>>): GoalId {
  const entries = Object.entries(weights) as [GoalId, number][];
  let best: GoalId = 'tidy';
  let most = -Infinity;
  for (const [goal, weight] of entries) {
    if (weight > most) {
      most = weight;
      best = goal;
    }
  }
  return best;
}

/** One person the player has a bond with. */
export interface Folk {
  readonly id: CharacterId;
  readonly kind: FolkKind;
  readonly name: string;
  readonly tagline: string;
  readonly bond: number;
  readonly band: BondBandDef;
  readonly focus: string;
  readonly daysShared: number;
}
