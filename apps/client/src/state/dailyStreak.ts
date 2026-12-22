/**
 * Real days played, as the game last heard them from the account server.
 *
 * The count and every reward come from `lib/streak.ts`, which only ever
 * reports what `keep_streak_day()` answered. The device's clock is used for
 * one thing: whether today is already counted, for the chip. It never
 * counts a day and never pays anything.
 *
 * The last answer is kept in localStorage, so a player who is offline or
 * signed out still sees their count, marked as not synced.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { type DailyStreak, daysFromRuns, daysReached, newDailyStreak } from '@roomate/sim';
import { keepStreakDay, readStreak, zoneMinutes, type KeptDay } from '../lib/streak.ts';

const STORAGE_KEY = 'roomate.streak.v1';

const count = z.number().int().nonnegative();

/** Before it was a count, a save held the run of days and the best one. */
const runSchema = z
  .object({ current: count, best: count, lastDay: z.number().int() })
  .transform(({ current, best, lastDay }): DailyStreak => ({
    days: daysFromRuns(current, best),
    lastDay,
  }));

const storedSchema = z.object({ days: count, lastDay: z.number().int() }).or(runSchema);

/** A milepost just reached, waiting for its card. */
export interface ReachedMilepost {
  readonly days: number;
  /** What the wallet confirmed for it. Null while mileposts pay nothing: then coins are not mentioned. */
  readonly paid: { readonly rewardMinor: number; readonly ledgerId: number } | null;
}

/** The mileposts one answer brings: every one it paid, and today's own if it was not. */
function reachedBy(answer: KeptDay): readonly ReachedMilepost[] {
  const paid = answer.paid.map(({ days, rewardMinor, ledgerId }): ReachedMilepost => ({
    days,
    paid: { rewardMinor, ledgerId },
  }));
  const today = answer.kept && daysReached(answer.daysPlayed).at(-1)?.days === answer.daysPlayed;
  if (!today || paid.some((one) => one.days === answer.daysPlayed)) return paid;
  return [...paid, { days: answer.daysPlayed, paid: null }];
}

export type StreakSync = 'unsynced' | 'keeping' | 'synced';

export interface DailyStreakStore {
  readonly streak: DailyStreak;
  readonly sync: StreakSync;
  /** Bumped when today is kept, so the chip can play its one pop. */
  readonly keptSeq: number;
  readonly milestones: readonly ReachedMilepost[];
  /** Read the stored row (no day is kept). */
  readonly refresh: () => Promise<void>;
  /** Keep today: the day recap in the flat while signed in. */
  readonly keep: () => Promise<KeptDay | null>;
  readonly dismissMilestone: () => void;
  readonly reset: () => void;
}

function read(): DailyStreak {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return newDailyStreak();
    const parsed = storedSchema.safeParse(JSON.parse(raw) as unknown);
    return parsed.success ? parsed.data : newDailyStreak();
  } catch {
    /* Storage refused or a half-written key: no streak shown, never a crash. */
    return newDailyStreak();
  }
}

function write(streak: DailyStreak): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(streak));
  } catch {
    /* The server holds the real one; nothing worth telling the player. */
  }
}

/** The device's idea of today, in the database's day numbers: for drawing only. */
export function deviceDay(nowMs: number, offsetMinutes: number): number {
  return Math.floor((nowMs / 60_000 + zoneMinutes(offsetMinutes)) / 1440);
}

/** Minutes past the device's local midnight: for drawing only. */
export function deviceMinute(nowMs: number, offsetMinutes: number): number {
  const minutes = Math.floor(nowMs / 60_000 + zoneMinutes(offsetMinutes));
  return ((minutes % 1440) + 1440) % 1440;
}

export const useDailyStreak = create<DailyStreakStore>((set, get) => ({
  streak: read(),
  sync: 'unsynced',
  keptSeq: 0,
  milestones: [],

  refresh: async () => {
    const stored = await readStreak();
    if (stored === null) return;
    write(stored);
    set({ streak: stored, sync: 'synced' });
  },

  keep: async () => {
    if (get().sync === 'keeping') return null;
    set({ sync: 'keeping' });
    const answer = await keepStreakDay();
    if (answer === null) {
      set({ sync: 'unsynced' });
      return null;
    }
    const streak: DailyStreak = { days: answer.daysPlayed, lastDay: answer.lastDay };
    write(streak);
    set({
      streak,
      sync: 'synced',
      keptSeq: answer.kept ? get().keptSeq + 1 : get().keptSeq,
      milestones: [...get().milestones, ...reachedBy(answer)],
    });
    return answer;
  },

  dismissMilestone: () => {
    set({ milestones: get().milestones.slice(1) });
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage refused. The record below is still cleared. */
    }
    set({ streak: newDailyStreak(), sync: 'unsynced', keptSeq: 0, milestones: [] });
  },
}));
