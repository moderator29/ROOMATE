/**
 * The real-day streak, as the game last heard it from the account server.
 *
 * The count, the best and every milestone come from `lib/streak.ts`, which
 * only ever reports what `keep_streak_day()` answered. The device's clock is
 * used for one thing: drawing the chip between answers (the at-risk ring in
 * the evening, the fade once a streak can no longer be carried). It never
 * keeps a day and never pays anything.
 *
 * The last answer is kept in localStorage, so a player who is offline or
 * signed out still sees their count, marked as not synced.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { type DailyStreak, newDailyStreak } from '@roomate/sim';
import { keepStreakDay, readStreak, zoneMinutes, type KeptDay } from '../lib/streak.ts';

const STORAGE_KEY = 'roomate.streak.v1';

const storedSchema = z.object({
  current: z.number().int().nonnegative(),
  best: z.number().int().nonnegative(),
  lastDay: z.number().int(),
  restWeek: z.number().int(),
});

/** A milestone the wallet has confirmed, waiting for its card. */
export interface PaidMilestone {
  readonly days: number;
  readonly rewardMinor: number;
  readonly ledgerId: number;
}

export type StreakSync = 'unsynced' | 'keeping' | 'synced';

export interface DailyStreakStore {
  readonly streak: DailyStreak;
  readonly sync: StreakSync;
  /** Bumped when today is kept, so the chip can play its one pop. */
  readonly keptSeq: number;
  /** The streak broke on the last keep: the phone says so, kindly, once. */
  readonly broke: boolean;
  readonly milestones: readonly PaidMilestone[];
  /** Read the stored row (no day is kept). */
  readonly refresh: () => Promise<void>;
  /** Keep today: the day recap in the flat while signed in. */
  readonly keep: () => Promise<KeptDay | null>;
  readonly dismissMilestone: () => void;
  readonly acknowledgeBreak: () => void;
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
  broke: false,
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
    const streak: DailyStreak = {
      current: answer.current,
      best: answer.best,
      lastDay: answer.lastDay,
      restWeek: answer.restWeek,
    };
    write(streak);
    set({
      streak,
      sync: 'synced',
      keptSeq: answer.kept ? get().keptSeq + 1 : get().keptSeq,
      broke: answer.broke,
      milestones: [...get().milestones, ...answer.paid],
    });
    return answer;
  },

  dismissMilestone: () => {
    set({ milestones: get().milestones.slice(1) });
  },

  acknowledgeBreak: () => {
    set({ broke: false });
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage refused. The record below is still cleared. */
    }
    set({ streak: newDailyStreak(), sync: 'unsynced', keptSeq: 0, broke: false, milestones: [] });
  },
}));
