/**
 * Real days played: a count that only goes up.
 *
 * The device counts a day when one is finished in the flat, for guests and
 * players alike, and keeps the count in localStorage. What a server holds is
 * read in one place (`lib/streak.ts`) and taken when it is more, so nobody
 * sees less than they had. Nothing here pays, and nothing here speaks of
 * coins.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { type DailyStreak, daysFromRuns, daysReached, keepDay, newDailyStreak } from '@roomate/sim';
import { readDaysPlayed, zoneMinutes } from '../lib/streak.ts';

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

/** A milepost just reached, waiting for its card. It carries no coins: this count pays none. */
export interface ReachedMilepost {
  readonly days: number;
}

export type StreakSync = 'unsynced' | 'synced';

export interface DailyStreakStore {
  readonly streak: DailyStreak;
  /** Whether a server has seen this very count. */
  readonly sync: StreakSync;
  /** Bumped when today is kept, so the chip can play its one pop. */
  readonly keptSeq: number;
  readonly milestones: readonly ReachedMilepost[];
  /** Take in what the server holds, if it holds more. No day is kept. */
  readonly refresh: () => Promise<void>;
  /** Count today, once: the day recap in the flat. True if it was not counted before. */
  readonly keep: () => boolean;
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
    /* Storage refused or a half-written key: a fresh count, never a crash. */
    return newDailyStreak();
  }
}

function write(streak: DailyStreak): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(streak));
  } catch {
    /* Storage refused: the count lasts as long as the page. */
  }
}

/** The device's idea of today, in the database's day numbers. */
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
    const held = await readDaysPlayed();
    if (held === null) return;
    const own = get().streak;
    const streak: DailyStreak = {
      days: Math.max(own.days, held.days),
      lastDay: Math.max(own.lastDay, held.lastDay),
    };
    write(streak);
    set({ streak, sync: held.days >= own.days ? 'synced' : 'unsynced' });
  },

  keep: () => {
    const now = Date.now();
    const today = deviceDay(now, new Date(now).getTimezoneOffset());
    const { streak, kept } = keepDay(get().streak, today);
    if (!kept) return false;
    write(streak);
    const milepost = daysReached(streak.days).at(-1)?.days === streak.days;
    set({
      streak,
      sync: 'unsynced',
      keptSeq: get().keptSeq + 1,
      milestones: milepost ? [...get().milestones, { days: streak.days }] : get().milestones,
    });
    return true;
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
