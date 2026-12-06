/**
 * Where a raccoon stands in Flat 3B.
 *
 * The Ranks screen used to show one unranked card with the player's own
 * average in it, which told nobody anything. A rank in ROOMATE is earned by
 * the four things the flat actually counts — chores finished, coins earned,
 * days survived and how clean the place was left — and it is compared
 * against the only three rivals there are: the roommates.
 *
 * Everything here is pure and tuned by numbers in this file. The screen does
 * no arithmetic of its own, and nothing in it is invented: the caller hands
 * over counts that came from the day recaps the simulation wrote.
 */

import type { CharacterId } from './characters.js';
import { coins } from './money.js';

/** The four things a standing is scored on. */
export type StandingCriterionId = 'chores' | 'coins' | 'days' | 'tidiness';

export interface StandingCriterionDef {
  readonly id: StandingCriterionId;
  /** Three words at most: it labels a row. */
  readonly label: string;
  /** What this one rewards. Twelve words or fewer. */
  readonly line: string;
  /** Share of the 100 points a standing is out of. */
  readonly weight: number;
  /** The count that scores the full weight. */
  readonly target: number;
}

/**
 * A full lease week, done properly, is a perfect score: four chores a day
 * for seven days, the wage that comes with them, the week survived, and the
 * flat left spotless. The weights add up to 100.
 */
export const STANDING_CRITERIA: readonly StandingCriterionDef[] = [
  {
    id: 'chores',
    label: 'Chores done',
    line: 'Four a day keeps the sink off your back.',
    weight: 30,
    target: 28,
  },
  {
    id: 'coins',
    label: 'Coins earned',
    line: 'Work pays. The rent jar notices.',
    weight: 25,
    target: coins(1260),
  },
  {
    id: 'days',
    label: 'Days survived',
    line: 'A whole lease week without being thrown out.',
    weight: 25,
    target: 7,
  },
  {
    id: 'tidiness',
    label: 'Tidiness',
    line: 'How the flat looked when you went to bed.',
    weight: 20,
    target: 100,
  },
];

export type RankTierId =
  | 'sofa-sleeper'
  | 'spare-key'
  | 'fair-share'
  | 'flat-favourite'
  | 'house-proud'
  | 'lease-legend';

export interface RankTierDef {
  readonly id: RankTierId;
  /** Two or three words. It sits in a badge. */
  readonly name: string;
  /** Lowest score, out of 100, that earns this tier. */
  readonly atLeast: number;
  /** What this tier says about you. Twelve words or fewer. */
  readonly line: string;
  /** What gets you into it. Twelve words or fewer. */
  readonly earns: string;
}

/**
 * Six tiers, lowest first. Everybody starts on the sofa; the top one takes a
 * clean week with the rent paid, which nobody manages by accident.
 */
export const RANK_TIERS: readonly RankTierDef[] = [
  {
    id: 'sofa-sleeper',
    name: 'Sofa Sleeper',
    atLeast: 0,
    line: 'You live here. That is as much as anyone will say.',
    earns: 'Turn up and finish one day in the flat.',
  },
  {
    id: 'spare-key',
    name: 'Spare Keyholder',
    atLeast: 18,
    line: 'They trust you with a key. Not the good one.',
    earns: 'A few chores, a few coins, two days standing.',
  },
  {
    id: 'fair-share',
    name: 'Fair Share',
    atLeast: 38,
    line: 'Nobody is counting your mugs any more.',
    earns: 'Half the week worked and the flat still liveable.',
  },
  {
    id: 'flat-favourite',
    name: 'Flat Favourite',
    atLeast: 56,
    line: 'Somebody saved you the last biscuit on purpose.',
    earns: 'Most of a week of chores, wages and a clean sink.',
  },
  {
    id: 'house-proud',
    name: 'House Proud',
    atLeast: 74,
    line: 'The flat looks like somebody chose it.',
    earns: 'A near-full week, decent coins, nothing left in the sink.',
  },
  {
    id: 'lease-legend',
    name: 'Lease Legend',
    atLeast: 90,
    line: 'The landlord asks after you by name. Warmly.',
    earns: 'A full lease week, rent covered, flat spotless.',
  },
];

/**
 * What a roommate is credited with for a day the flat saw him tidying.
 *
 * The recap stores whatever each roommate spent most of a day doing, not a
 * tally of his chores — so a day of tidying is worth this many chores and
 * the wage that comes with them, and a day spent on anything else is worth
 * none. It is deliberately short of the player's own four-a-day target: a
 * roommate who tidies all day is pulling his weight, not winning the lease.
 */
export const MATE_CHORES_PER_TIDY_DAY = 2;

/** What a standing is scored from. Counts, never guesses. */
export interface StandingInput {
  /** Chores this raccoon was seen finishing. */
  readonly choresDone: number;
  /** Earned into their own pocket, in minor units. */
  readonly coinsEarned: number;
  /** Days finished in the flat. */
  readonly daysSurvived: number;
  /** How clean the flat was on their watch, 0 to 100. */
  readonly tidiness: number;
}

const EMPTY: StandingInput = { choresDone: 0, coinsEarned: 0, daysSurvived: 0, tidiness: 0 };

/** The count a criterion reads off an input. */
export function criterionValue(id: StandingCriterionId, input: StandingInput): number {
  switch (id) {
    case 'chores':
      return input.choresDone;
    case 'coins':
      return input.coinsEarned;
    case 'days':
      return input.daysSurvived;
    case 'tidiness':
      return input.tidiness;
  }
}

/** How far one criterion has got, 0 to 1. */
export function criterionShare(criterion: StandingCriterionDef, input: StandingInput): number {
  const value = criterionValue(criterion.id, input);
  if (criterion.target <= 0) return 0;
  return Math.min(1, Math.max(0, value / criterion.target));
}

/** A standing out of 100, from the four weighted criteria. */
export function standingScore(input: StandingInput): number {
  let total = 0;
  for (const criterion of STANDING_CRITERIA) {
    total += criterionShare(criterion, input) * criterion.weight;
  }
  return Math.round(total);
}

/** The tier a score has earned. Never undefined: the first tier starts at 0. */
export function tierFor(score: number): RankTierDef {
  let earned = RANK_TIERS[0];
  if (earned === undefined) throw new Error('No rank tiers are defined.');
  for (const tier of RANK_TIERS) {
    if (score >= tier.atLeast) earned = tier;
  }
  return earned;
}

/** The tier above, or null at the top of the table. */
export function nextTier(score: number): RankTierDef | null {
  return RANK_TIERS.find((tier) => tier.atLeast > score) ?? null;
}

/** How far through the current tier a score is, 0 to 1. Full at the top. */
export function tierProgress(score: number): number {
  const here = tierFor(score);
  const above = nextTier(score);
  if (above === null) return 1;
  const span = above.atLeast - here.atLeast;
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, (score - here.atLeast) / span));
}

/** Points still needed for the next tier. Zero at the top. */
export function pointsToNext(score: number): number {
  const above = nextTier(score);
  return above === null ? 0 : Math.max(0, above.atLeast - score);
}

/** One raccoon in the table, before it is ranked. */
export interface StandingEntry {
  readonly id: CharacterId;
  readonly name: string;
  /** True for the player's own row, so the screen can mark it. */
  readonly you: boolean;
  readonly input: StandingInput;
}

export interface RankedStanding extends StandingEntry {
  readonly score: number;
  readonly tier: RankTierDef;
  /** 1 is top of the flat. Equal scores share a place. */
  readonly place: number;
}

/**
 * The flat, in order, best first. Equal scores share a place, so a dead heat
 * reads as a dead heat rather than an alphabetical lie.
 */
export function rankStandings(entries: readonly StandingEntry[]): readonly RankedStanding[] {
  const scored = entries.map((entry) => ({
    ...entry,
    score: standingScore(entry.input),
    tier: tierFor(standingScore(entry.input)),
  }));
  scored.sort((a, b) => b.score - a.score);
  let place = 0;
  let lastScore: number | null = null;
  return scored.map((entry, index) => {
    if (lastScore === null || entry.score !== lastScore) place = index + 1;
    lastScore = entry.score;
    return { ...entry, place };
  });
}

/** An empty standing, for a raccoon nobody has seen do anything yet. */
export function emptyStanding(): StandingInput {
  return EMPTY;
}
