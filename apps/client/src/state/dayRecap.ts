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

import { useEffect } from 'react';
import { create } from 'zustand';
import { z } from 'zod';
import {
  DAY_CHORE_TARGET,
  DAY_GRADES,
  DAY_SCORE_WEIGHTS,
  DAY_XP,
  ECONOMY,
  NEEDS,
  NEED_DISPLAY,
  PURSE,
  type DayGrade,
  type NeedKey,
  t,
} from '@roomate/content';
import { useGameStore, type GameState } from '../game/store.ts';
import { roomHousehold, type ServerPay } from '../net/household.ts';
import { useProfile } from './profile.ts';
import { reportSaveIssue } from './saveHealth.ts';

const STORAGE_KEY = 'roomate.days.v1';

/** How many days of history are kept. One lease is seven days. */
export const HISTORY_DAYS = 7;

const gradeSchema = z.enum(['S', 'A', 'B', 'C', 'D']);

const mateSchema = z.object({ id: z.string(), name: z.string(), doing: z.string() });

/** One movement of the household jar, as it was seen happening. */
const ledgerSchema = z.object({
  /** Minute of the sim day it happened on. */
  minute: z.number().int().min(0),
  /** What the flat was doing at the time. Never a guess dressed as a fact. */
  label: z.string(),
  /**
   * What kind of movement it was, for anything that has to act on it.
   *
   * The label is for a player to read and may be reworded or translated at
   * any time; this is for code. Lights Out used to work out whether a line
   * was the rent by comparing its label against the English string `Rent`,
   * so rewording the label would have quietly reclassified every rent
   * payment in the game as ordinary spending.
   *
   * Defaulted, because saves written before this field existed are still
   * read: an older line comes back as `household`, which is what the recap
   * says when it does not know.
   */
  kind: z.enum(['rent', 'chore', 'event', 'household']).default('household'),
  /** Signed, in minor units. */
  amount: z.number().int(),
});
export type LedgerLine = z.infer<typeof ledgerSchema>;

/** How many lines one day keeps. Enough to read, small enough to store. */
export const LEDGER_MAX = 16;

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
  /** The home's weekly rent, by its tier. Older recaps left it out: the shared flat's. */
  rentMinor: z.number().int().positive().optional(),
  /** The need that finished lowest, and where it finished. */
  lowestNeed: z.enum(['hunger', 'energy', 'hygiene', 'social', 'sanity']),
  lowestNeedValue: z.number(),
  /** What each roommate was doing most of the day, as the HUD reported it. */
  mates: z.array(mateSchema),
  /** Every movement of the jar during the day, newest last. */
  ledger: z.array(ledgerSchema).max(LEDGER_MAX).default([]),
});

export type DaySummary = z.infer<typeof summarySchema>;

/**
 * Read a stored week, one day at a time.
 *
 * A day that cannot be trusted — written by an older build, edited by hand,
 * half-written when the tab was closed — costs the player that day and not
 * the week. Exported so the rule is testable without a browser.
 */
export function parseHistory(stored: unknown): readonly DaySummary[] {
  if (!Array.isArray(stored)) return [];
  const days: DaySummary[] = [];
  for (const entry of stored) {
    const result = summarySchema.safeParse(entry);
    if (result.success) days.push(result.data);
  }
  return days.slice(0, HISTORY_DAYS);
}

function readHistory(): readonly DaySummary[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    reportSaveIssue('blocked');
    return [];
  }
  if (raw === null) return [];
  try {
    const stored: unknown = JSON.parse(raw);
    const days = parseHistory(stored);
    // A week that came back shorter than it was stored lost days to a bad
    // entry. The player keeps what survived and is told the rest went.
    if (Array.isArray(stored) && days.length < Math.min(stored.length, HISTORY_DAYS)) {
      reportSaveIssue('partial');
    }
    return days;
  } catch {
    reportSaveIssue('unreadable');
    return [];
  }
}

function writeHistory(history: readonly DaySummary[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // A locked-down browser still plays; it just forgets the week.
    reportSaveIssue('blocked');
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
  /** The home's weekly rent. Left out, the shared flat's. */
  readonly rentMinor?: number;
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
    share(input.balanceEnd, input.rentMinor ?? ECONOMY.rentAmount) * DAY_SCORE_WEIGHTS.rentFund;
  return Math.round(score);
}

/**
 * What the day earned in experience.
 *
 * Separate from `scoreDay` on purpose, and this is the whole point of it:
 * the score is a judgement of the day and a fifth of it is how full the
 * rent jar is, so paying experience out of the score meant **holding coins
 * granted levels and spending coins took them away**. Buying something
 * would have cost the player twice. Coins and experience are not the same
 * thing (`docs/DIRECTIVE.md`, the founder's note of 8 December), and the
 * only place they meet is a player who worked for both.
 *
 * So this counts what was done: chores finished, the day got through, the
 * rent settled on the day it fell due, and nothing left at critical. A
 * shift's own experience is paid when the shift is worked and is not
 * counted again here. The numbers live in `packages/content`.
 */
export function dayXp(summary: {
  readonly choresDone: number;
  readonly rentPaid: boolean;
  readonly lowestNeedValue: number;
}): number {
  const chores = Math.max(0, Math.floor(summary.choresDone)) * DAY_XP.perChore;
  const rent = summary.rentPaid ? DAY_XP.rentPaid : 0;
  const held = summary.lowestNeedValue >= DAY_XP.heldTogetherAbove ? DAY_XP.heldTogether : 0;
  return chores + DAY_XP.survived + rent + held;
}

export function gradeFor(score: number, day = 0): { grade: DayGrade; line: string } {
  const band = DAY_GRADES.find((candidate) => score >= candidate.atLeast) ?? DAY_GRADES[0];
  // DAY_GRADES is never empty and its last band starts at zero, so a band is
  // always found; the fallback is only here to satisfy the index signature.
  if (band === undefined) throw new Error('No grade bands are defined.');
  // One line per day, cycling, so a week does not repeat a sentence.
  const line = band.lines[Math.abs(Math.round(day)) % band.lines.length] ?? band.line;
  return { grade: band.grade, line };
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

/** A point on the sim clock, as the watcher last saw it. */
export interface ClockSample {
  readonly day: number;
  readonly minuteOfDay: number;
}

/**
 * Whether the clock moving from one sample to the next is a day ending.
 *
 * A day ends when the next day begins straight after it: one day on, with
 * the minute wrapped round past midnight (or forward to the morning, when
 * the night was slept through). Anything else is the clock being set, not
 * running: a save restored on day 3 at two in the afternoon jumps from the
 * store's unset day 1, and was showing a recap of a day nobody played and
 * paying a purse for it on every reload.
 */
export function dayTurned(before: ClockSample, now: ClockSample): boolean {
  return now.day === before.day + 1 && now.minuteOfDay < before.minuteOfDay;
}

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
export function summariseWeek(history: readonly DaySummary[], endDay: number): WeekSummary {
  const first = endDay - ECONOMY.rentEveryDays + 1;
  const days = history
    .filter((day) => day.day >= first && day.day <= endDay)
    .sort((a, b) => a.day - b.day);
  const score =
    days.length === 0 ? 0 : Math.round(days.reduce((sum, d) => sum + d.score, 0) / days.length);
  const { grade, line } = gradeFor(score, endDay);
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
/** The weekly rent a recap was written against. */
export function rentOf(summary: DaySummary): number {
  return summary.rentMinor ?? ECONOMY.rentAmount;
}

export function adviceFor(summary: DaySummary): DayAdvice {
  if (summary.choresDone < DAY_CHORE_TARGET) return 'chores';
  if (summary.cleanliness < ECONOMY.messyBelow) return 'clean';
  if (summary.lowestNeedValue < NEEDS.complainBelow) return 'need';
  if (summary.balanceEnd < rentOf(summary)) return 'rent';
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
  /** The home's weekly rent, by its tier. Left out, the shared flat's. */
  readonly rentMinor?: number;
  /** Whichever activity each roommate spent most of the day on. */
  readonly mates: readonly { readonly id: string; readonly name: string; readonly doing: string }[];
  /** The jar's movements, in the order they were seen. */
  readonly ledger: readonly LedgerLine[];
  /** The server's part in the day's pay. Left out, it has none. */
  readonly server?: ServerPay;
}

/**
 * Who pays what for a day. One side pays the bonus, and one side pays each
 * chore: where a room pays, or has already paid, this device does not.
 */
function dayPay(
  chores: number,
  clean: boolean,
  server?: ServerPay,
): { readonly deviceMinor: number; readonly serverMinor: number } {
  const ownChores =
    server?.paysChores === true ? 0 : Math.max(0, chores - (server?.choresSettled ?? 0));
  const serverPaysDay = server !== undefined && (server.paysDay || server.bonusMinor > 0);
  return {
    deviceMinor: ownChores * PURSE.choreWage + (clean && !serverPaysDay ? PURSE.dayBonus : 0),
    serverMinor: (server?.wagesMinor ?? 0) + (server?.bonusMinor ?? 0),
  };
}

const isClean = (cleanliness: number): boolean => cleanliness >= ECONOMY.grimyBelow;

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
    rentMinor: input.rentMinor ?? ECONOMY.rentAmount,
  });
  const { grade, line } = gradeFor(score, input.began.day);
  const pay = dayPay(chores, isClean(input.cleanliness), input.server);

  return {
    day: input.began.day,
    score,
    grade,
    line,
    choresDone: chores,
    cleanliness: Math.round(input.cleanliness),
    balanceStart: input.began.balance,
    balanceEnd: input.now.balance,
    purseEarned: pay.deviceMinor + pay.serverMinor,
    rentPaid: input.now.rentPaidThroughDay > input.began.rentPaidThroughDay,
    daysUntilRent: input.daysUntilRent,
    rentMinor: input.rentMinor ?? ECONOMY.rentAmount,
    lowestNeed: worst.key,
    lowestNeedValue: Math.round(worst.value),
    mates: input.mates.map((mate) => ({ id: mate.id, name: mate.name, doing: mate.doing })),
    ledger: input.ledger.slice(-LEDGER_MAX),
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

/**
 * What to call a movement of the jar, from what the flat was doing when it
 * happened.
 *
 * The sim does not report a reason, so this reads one off the state around
 * the change: the rent counter moving, a chore finishing, an event being
 * answered, an interaction in flight. When none of those explain it the line
 * says so plainly rather than inventing a cause — somebody else in the flat
 * earned or spent it, which is true and is all we know.
 */
function ledgerLabel(
  state: GameState,
  previous: Reading,
  now: Reading,
  lastAction: string | null,
  outcomeChanged: boolean,
): Pick<LedgerLine, 'label' | 'kind'> {
  if (now.rentPaidThroughDay > previous.rentPaidThroughDay) {
    return { label: LEDGER_LABEL.rent, kind: 'rent' };
  }
  if (now.choresDone > previous.choresDone) {
    return { label: lastAction ?? LEDGER_LABEL.chore, kind: 'chore' };
  }
  if (outcomeChanged && state.eventOutcome !== null) {
    return { label: LEDGER_LABEL.event, kind: 'event' };
  }
  if (lastAction !== null) return { label: lastAction, kind: 'household' };
  return { label: LEDGER_LABEL.household, kind: 'household' };
}

/** The four things a jar movement can honestly be called. */
const LEDGER_LABEL = {
  rent: 'Rent',
  chore: 'A chore, done',
  event: 'Something happened',
  household: 'Somebody in the flat',
} as const;

/**
 * Watches the sim for a day turning, and settles the day that ended.
 *
 * Roommate activity is sampled rather than totalled: the store only ever
 * reports what each of them is doing right now, so the recap counts those
 * readings and reports whichever activity each of them spent most of the day
 * on. It is an observation, which is exactly what the player's own evening
 * would be.
 *
 * One side pays, by `dayPay`: what a room pays for is in the player's purse
 * on the server, and this device only reports it.
 */
export function watchDays(): () => void {
  let start: Reading = reading(useGameStore.getState());
  let tally = new Map<string, Map<string, number>>();
  let ledger: LedgerLine[] = [];
  let seen: Reading = reading(useGameStore.getState());
  let seenClock: ClockSample = useGameStore.getState().clock;
  let lastAction: string | null = null;
  let lastOutcome: string | null = null;

  return useGameStore.subscribe((state) => {
    // Watch the jar between pushes, so the recap can show where the day's
    // money actually went rather than one number for the whole day.
    const sample = reading(state);
    const before = seenClock;
    seenClock = state.clock;
    const outcomeChanged = state.eventOutcome !== lastOutcome;
    if (state.action !== null) lastAction = state.action.label;
    if (sample.balance !== seen.balance && sample.day === seen.day) {
      ledger = [
        ...ledger,
        {
          minute: Math.round(state.clock.minuteOfDay),
          ...ledgerLabel(state, seen, sample, lastAction, outcomeChanged),
          amount: sample.balance - seen.balance,
        },
      ].slice(-LEDGER_MAX);
      lastAction = state.action === null ? null : lastAction;
    }
    lastOutcome = state.eventOutcome;
    seen = sample;

    for (const mate of state.roommates) {
      if (mate.doing === '') continue;
      const counts = tally.get(mate.id) ?? new Map<string, number>();
      counts.set(mate.doing, (counts.get(mate.doing) ?? 0) + 1);
      tally.set(mate.id, counts);
    }

    const now = reading(state);
    const began = start;
    if (now.day <= began.day) {
      // Still the same day, or a fresh game that has reset the clock.
      if (now.day < began.day) start = now;
      return;
    }
    if (!dayTurned(before, state.clock)) {
      // The clock was set, not run: start the day from here.
      start = now;
      tally = new Map();
      ledger = [];
      return;
    }

    const server = roomHousehold.takeDay();
    const summary = summariseDay({
      began,
      now,
      cleanliness: state.household.cleanliness,
      needs: state.needs,
      daysUntilRent: state.daysUntilRent,
      rentMinor: state.household.rentMinor,
      mates: mostSeen(tally, state.roommates),
      ledger,
      server,
    });

    useDayRecap.getState().record(summary);
    // The server's part is in the player's purse there already.
    const { deviceMinor } = dayPay(
      summary.choresDone,
      isClean(state.household.cleanliness),
      server,
    );
    if (deviceMinor > 0) useProfile.getState().addCoins(deviceMinor, t('jar.note.cut'));
    useProfile.getState().addStats({
      daysSurvived: 1,
      choresDone: summary.choresDone,
      ...(summary.rentPaid ? { rentPaid: 1 } : {}),
      coinsEarnedMinor: summary.purseEarned,
    });

    start = now;
    tally = new Map();
    ledger = [];
  });
}

/** `watchDays`, for as long as the component that calls it is on screen. */
export function useDayWatch(): void {
  useEffect(() => watchDays(), []);
}
