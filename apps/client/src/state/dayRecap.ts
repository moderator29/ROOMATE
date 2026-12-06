/**
 * The day that just ended, as numbers the player can read.
 *
 * Nothing here decides anything about the flat. The simulation runs in
 * `packages/sim` and reports through `game/store.ts`; this watches that
 * report, takes a reading at the start of each sim day and another when the
 * day turns, and turns the difference into a recap. Every figure on the
 * recap screen comes from one of those two readings, so there is no number
 * in it that the sim did not produce.
 *
 * The last week of recaps is kept in localStorage, which is what gives the
 * Events, Stats and Leaderboard screens something true to show outside the
 * flat.
 */

import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import { z } from 'zod';
import {
  DAY_CHORE_TARGET,
  DAY_GRADES,
  DAY_SCORE_WEIGHTS,
  ECONOMY,
  NEEDS,
  NEED_DISPLAY,
  PURSE,
  type DayGrade,
  type NeedKey,
} from '@roomate/content';
import { useGameStore, type GameState } from '../game/store.ts';
import { useProfile } from './profile.ts';

const STORAGE_KEY = 'roomate.days.v1';

/** How many days of history are kept. One lease is seven days. */
export const HISTORY_DAYS = 7;

const gradeSchema = z.enum(['S', 'A', 'B', 'C', 'D']);

const mateSchema = z.object({ id: z.string(), name: z.string(), doing: z.string() });

const summarySchema = z.object({
  /** The sim day that ended. */
  day: z.number().int().positive(),
  score: z.number().int().min(0).max(100),
  grade: gradeSchema,
  line: z.string(),
  /** Chores finished by the household during the day. */
  choresDone: z.number().int().nonnegative(),
  /** The flat's cleanliness when the day turned, 0 to 100. */
  cleanliness: z.number(),
  /** The household jar at the start and at the end, in minor units. */
  balanceStart: z.number().int(),
  balanceEnd: z.number().int(),
  /** Paid into the player's own purse for the day's work. */
  purseEarned: z.number().int().nonnegative(),
  /** True when the rent was settled during this day. */
  rentPaid: z.boolean(),
  /** Sim days left before the next rent falls due. */
  daysUntilRent: z.number().int().nonnegative(),
  /** The need that finished lowest, and where it finished. */
  lowestNeed: z.enum(['hunger', 'energy', 'hygiene', 'social', 'sanity']),
  lowestNeedValue: z.number(),
  /** What each roommate was doing most of the day, as the HUD reported it. */
  mates: z.array(mateSchema),
});

export type DaySummary = z.infer<typeof summarySchema>;

const historySchema = z.array(summarySchema).max(HISTORY_DAYS);

function readHistory(): readonly DaySummary[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const result = historySchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

function writeHistory(history: readonly DaySummary[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // A locked-down browser still plays; it just forgets the week.
  }
}

export interface DayRecapStore {
  /** Newest first. At most `HISTORY_DAYS` entries. */
  readonly history: readonly DaySummary[];
  /** The recap waiting to be shown, or null. */
  readonly pending: DaySummary | null;
  readonly record: (summary: DaySummary) => void;
  readonly dismiss: () => void;
  readonly clear: () => void;
}

export const useDayRecap = create<DayRecapStore>((set, get) => ({
  history: readHistory(),
  pending: null,

  record: (summary) => {
    const history = [summary, ...get().history].slice(0, HISTORY_DAYS);
    set({ history, pending: summary });
    writeHistory(history);
  },

  dismiss: () => {
    set({ pending: null });
  },

  clear: () => {
    set({ history: [], pending: null });
    writeHistory([]);
  },
}));

export interface DayScoreInput {
  readonly choresDone: number;
  readonly cleanliness: number;
  readonly lowestNeedValue: number;
  readonly balanceEnd: number;
}

/**
 * A day out of 100, from the four things the sim counts: chores finished,
 * how the flat is holding up, the worst need left standing, and how far the
 * jar has got towards the rent.
 */
export function scoreDay(input: DayScoreInput): number {
  const share = (value: number, of: number): number => Math.min(1, Math.max(0, value / of));
  const score =
    share(input.choresDone, DAY_CHORE_TARGET) * DAY_SCORE_WEIGHTS.chores +
    share(input.cleanliness, ECONOMY.cleanlinessMax) * DAY_SCORE_WEIGHTS.cleanliness +
    share(input.lowestNeedValue, 100) * DAY_SCORE_WEIGHTS.needs +
    share(input.balanceEnd, ECONOMY.rentAmount) * DAY_SCORE_WEIGHTS.rentFund;
  return Math.round(score);
}

export function gradeFor(score: number): { grade: DayGrade; line: string } {
  const band = DAY_GRADES.find((candidate) => score >= candidate.atLeast) ?? DAY_GRADES[0];
  // DAY_GRADES is never empty and its last band starts at zero, so a band is
  // always found; the fallback is only here to satisfy the index signature.
  if (band === undefined) throw new Error('No grade bands are defined.');
  return { grade: band.grade, line: band.line };
}

/** The lowest of the five needs, with the label the player knows it by. */
export function lowestNeed(needs: GameState['needs']): {
  key: NeedKey;
  value: number;
  label: string;
} {
  const keys: readonly NeedKey[] = ['hunger', 'energy', 'hygiene', 'social', 'sanity'];
  let worst: NeedKey = 'hunger';
  for (const key of keys) {
    if (needs[key] < needs[worst]) worst = key;
  }
  return { key: worst, value: needs[worst], label: NEED_DISPLAY[worst].label };
}

/** One snapshot of the household's counters. Taken twice a day. */
export interface Reading {
  day: number;
  choresDone: number;
  balance: number;
  rentPaidThroughDay: number;
}

export function reading(state: GameState): Reading {
  return {
    day: state.clock.day,
    choresDone: state.household.choresDone,
    balance: state.household.balance,
    rentPaidThroughDay: state.household.rentPaidThroughDay,
  };
}

/**
 * Watches the sim for a day turning, for as long as the flat is on screen.
 *
 * Roommate activity is sampled rather than totalled: the store only ever
 * reports what each of them is doing right now, so the recap counts those
 * readings and reports whichever activity each of them spent most of the day
 * on. It is an observation, which is exactly what the player's own evening
 * would be.
 */
export interface WeekSummary {
  /** The sim day the lease week ended on. */
  readonly endDay: number;
  /** The days of that week that were actually finished, oldest first. */
  readonly days: readonly DaySummary[];
  readonly score: number;
  readonly grade: DayGrade;
  readonly line: string;
  readonly choresDone: number;
  readonly purseEarned: number;
  readonly rentPaid: boolean;
  /** The best day of the week, or null when none were finished. */
  readonly best: DaySummary | null;
}

/**
 * The lease week, from the days already stored. A week is graded on the mean
 * of its days, so the report card cannot disagree with the recaps that made
 * it, and nothing in it is counted twice.
 */
export function summariseWeek(
  history: readonly DaySummary[],
  endDay: number,
): WeekSummary {
  const first = endDay - ECONOMY.rentEveryDays + 1;
  const days = history
    .filter((day) => day.day >= first && day.day <= endDay)
    .sort((a, b) => a.day - b.day);
  const score =
    days.length === 0 ? 0 : Math.round(days.reduce((sum, d) => sum + d.score, 0) / days.length);
  const { grade, line } = gradeFor(score);
  let best: DaySummary | null = null;
  for (const day of days) {
    if (best === null || day.score > best.score) best = day;
  }
  return {
    endDay,
    days,
    score,
    grade,
    line,
    choresDone: days.reduce((sum, d) => sum + d.choresDone, 0),
    purseEarned: days.reduce((sum, d) => sum + d.purseEarned, 0),
    rentPaid: days.some((d) => d.rentPaid),
    best,
  };
}

/** True when this day is the last of a lease week, so rent has fallen due. */
export function endsLeaseWeek(day: number): boolean {
  return day > 0 && day % ECONOMY.rentEveryDays === 0;
}

/** The one thing most worth fixing tomorrow, named by what the day showed. */
export type DayAdvice = 'chores' | 'clean' | 'need' | 'rent' | 'none';

/**
 * Reads a finished day and picks the single weakest thing in it, in the
 * order the flat punishes them: chores first, then the state of the place,
 * then the raccoon, then the money. One line, never a list.
 */
export function adviceFor(summary: DaySummary): DayAdvice {
  if (summary.choresDone < DAY_CHORE_TARGET) return 'chores';
  if (summary.cleanliness < ECONOMY.messyBelow) return 'clean';
  if (summary.lowestNeedValue < NEEDS.complainBelow) return 'need';
  if (summary.balanceEnd < ECONOMY.rentAmount) return 'rent';
  return 'none';
}

export interface SummariseInput {
  /** The reading taken when the day began. */
  readonly began: Reading;
  /** The reading taken as the day turned. */
  readonly now: Reading;
  readonly cleanliness: number;
  readonly needs: GameState['needs'];
  readonly daysUntilRent: number;
  /** Whichever activity each roommate spent most of the day on. */
  readonly mates: readonly { readonly id: string; readonly name: string; readonly doing: string }[];
}

/**
 * Turn two readings into a recap. Pure, so the whole shape of a day's report
 * is testable without a running simulation.
 */
export function summariseDay(input: SummariseInput): DaySummary {
  const chores = Math.max(0, input.now.choresDone - input.began.choresDone);
  const worst = lowestNeed(input.needs);
  const score = scoreDay({
    choresDone: chores,
    cleanliness: input.cleanliness,
    lowestNeedValue: worst.value,
    balanceEnd: input.now.balance,
  });
  const { grade, line } = gradeFor(score);
  const bonus = input.cleanliness >= ECONOMY.grimyBelow ? PURSE.dayBonus : 0;

  return {
    day: input.began.day,
    score,
    grade,
    line,
    choresDone: chores,
    cleanliness: Math.round(input.cleanliness),
    balanceStart: input.began.balance,
    balanceEnd: input.now.balance,
    purseEarned: chores * PURSE.choreWage + bonus,
    rentPaid: input.now.rentPaidThroughDay > input.began.rentPaidThroughDay,
    daysUntilRent: input.daysUntilRent,
    lowestNeed: worst.key,
    lowestNeedValue: Math.round(worst.value),
    mates: input.mates.map((mate) => ({ id: mate.id, name: mate.name, doing: mate.doing })),
  };
}

/** The activity each roommate was seen doing most often. */
function mostSeen(
  tally: Map<string, Map<string, number>>,
  roommates: GameState['roommates'],
): { id: string; name: string; doing: string }[] {
  return roommates.map((mate) => {
    const counts = tally.get(mate.id);
    let best = mate.doing;
    let most = 0;
    if (counts) {
      for (const [doing, count] of counts) {
        if (count > most) {
          most = count;
          best = doing;
        }
      }
    }
    return { id: mate.id, name: mate.name, doing: best };
  });
}

export function useDayWatch(): void {
  const record = useDayRecap((s) => s.record);
  const addCoins = useProfile((s) => s.addCoins);
  const addStats = useProfile((s) => s.addStats);
  const start = useRef<Reading>(reading(useGameStore.getState()));
  const tally = useRef(new Map<string, Map<string, number>>());

  useEffect(() => {
    const unsubscribe = useGameStore.subscribe((state) => {
      for (const mate of state.roommates) {
        if (mate.doing === '') continue;
        const counts = tally.current.get(mate.id) ?? new Map<string, number>();
        counts.set(mate.doing, (counts.get(mate.doing) ?? 0) + 1);
        tally.current.set(mate.id, counts);
      }

      const now = reading(state);
      const began = start.current;
      if (now.day <= began.day) {
        // Still the same day, or a fresh game that has reset the clock.
        if (now.day < began.day) start.current = now;
        return;
      }

      const summary = summariseDay({
        began,
        now,
        cleanliness: state.household.cleanliness,
        needs: state.needs,
        daysUntilRent: state.daysUntilRent,
        mates: mostSeen(tally.current, state.roommates),
      });

      record(summary);
      if (summary.purseEarned > 0) addCoins(summary.purseEarned);
      addStats({
        daysSurvived: 1,
        choresDone: summary.choresDone,
        ...(summary.rentPaid ? { rentPaid: 1 } : {}),
      });

      start.current = now;
      tally.current = new Map();
    });
    return unsubscribe;
  }, [record, addCoins, addStats]);
}
