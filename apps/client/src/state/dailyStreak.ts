/**
 * Real days played: a count that only goes up. Whose number is shown:
 *
 * - Where there are accounts: the game server's, once its answer carries
 *   one (`serverSays`). Until then nothing, for guests and players alike.
 *   No figure of an account's is kept on the device.
 * - A build with no accounts at all: the device counts for itself. That can
 *   be edited, so it must never earn anything.
 *
 * Nothing here pays, and nothing here speaks of coins.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { type DailyStreak, daysFromRuns, daysReached, keepDay, newDailyStreak } from '@roomate/sim';
import { useSession } from '../auth/session.ts';
import { accountsConfigured } from '../lib/supabase.ts';

const STORAGE_KEY = 'roomate.days.v2';
/** What a device held when it was a run of days. */
const OLD_KEY = 'roomate.streak.v1';

const count = z.number().int().nonnegative();
const playedSchema = z.object({ days: count, lastDay: z.number().int() });
const oldSchema = z
  .object({ current: count, best: count, lastDay: z.number().int() })
  .transform(({ current, best, lastDay }): DailyStreak => ({
    days: daysFromRuns(current, best),
    lastDay,
  }));

/** `days` on the game server's answer: never there as a zero, only absent. */
export interface ServerDays {
  readonly played: number;
  /** Whether today already counts. The server's day is a UTC date. */
  readonly today: boolean;
}

/** A milepost just reached, waiting for its card. It carries no coins: this count pays none. */
export interface ReachedMilepost {
  readonly days: number;
}

export type StreakSync = 'unsynced' | 'synced';

export interface DailyStreakStore {
  readonly streak: DailyStreak;
  /** Whether there is a count to show at all. */
  readonly shows: boolean;
  /** Whether this is the server's own count. */
  readonly sync: StreakSync;
  /** Bumped when today is kept, so the chip can play its one pop. */
  readonly keptSeq: number;
  readonly milestones: readonly ReachedMilepost[];
  /**
   * The game server's count for whoever is signed in, or null when its answer
   * has none. Nothing calls this until the backend's `useDaysPlayed()` is on
   * the base: this is the one place it goes in.
   */
  readonly serverSays: (days: ServerDays | null) => void;
  /** A day was finished in the flat: counted here only where there are no accounts. */
  readonly keep: () => void;
  readonly dismissMilestone: () => void;
  readonly reset: () => void;
}

/** Minutes east of UTC. */
function zoneMinutes(offsetFromDate: number): number {
  return Math.max(-720, Math.min(840, -Math.round(offsetFromDate)));
}

/** The device's idea of today, in whole days. */
export function deviceDay(nowMs: number, offsetMinutes: number): number {
  return Math.floor((nowMs / 60_000 + zoneMinutes(offsetMinutes)) / 1440);
}

/** Minutes past the device's local midnight: for drawing only. */
export function deviceMinute(nowMs: number, offsetMinutes: number): number {
  const minutes = Math.floor(nowMs / 60_000 + zoneMinutes(offsetMinutes));
  return ((minutes % 1440) + 1440) % 1440;
}

function today(): number {
  const now = Date.now();
  return deviceDay(now, new Date(now).getTimezoneOffset());
}

function readKey(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: a fresh count, never a crash. */
    return null;
  }
}

/** Keeps the device's own count, or clears it away. */
function write(streak: DailyStreak | null): void {
  try {
    window.localStorage.removeItem(OLD_KEY);
    if (streak === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(streak));
  } catch {
    /* Storage refused: the count lasts as long as the page. */
  }
}

/** Where the count starts. With accounts, whatever a device still holds is cleared from it. */
function opening(): DailyStreak {
  if (accountsConfigured) {
    write(null);
    return newDailyStreak();
  }
  const own = playedSchema.safeParse(readKey(STORAGE_KEY));
  const old = oldSchema.safeParse(readKey(OLD_KEY));
  return own.data ?? old.data ?? newDailyStreak();
}

const milepostAt = (days: number): readonly ReachedMilepost[] =>
  daysReached(days).at(-1)?.days === days ? [{ days }] : [];

const NOTHING = {
  shows: !accountsConfigured,
  sync: 'unsynced',
  keptSeq: 0,
  milestones: [],
} as const;

export const useDailyStreak = create<DailyStreakStore>((set, get) => ({
  streak: opening(),
  ...NOTHING,

  serverSays: (days) => {
    if (days === null) {
      set({ streak: newDailyStreak(), ...NOTHING });
      return;
    }
    const before = get();
    const streak = { days: days.played, lastDay: today() - (days.today ? 0 : 1) };
    /* One more than he has already been shown: the day went in while he was here. */
    const isNew = before.sync === 'synced' && streak.days > before.streak.days;
    set({
      streak,
      shows: true,
      sync: 'synced',
      keptSeq: before.keptSeq + (isNew ? 1 : 0),
      milestones: isNew ? [...before.milestones, ...milepostAt(streak.days)] : before.milestones,
    });
  },

  keep: () => {
    if (accountsConfigured) return;
    const { streak, kept } = keepDay(get().streak, today());
    if (!kept) return;
    write(streak);
    set({
      streak,
      keptSeq: get().keptSeq + 1,
      milestones: [...get().milestones, ...milepostAt(streak.days)],
    });
  },

  dismissMilestone: () => {
    set({ milestones: get().milestones.slice(1) });
  },

  reset: () => {
    write(null);
    set({ streak: newDailyStreak(), ...NOTHING });
  },
}));

/* Whoever signs in or out takes no figure from the one before. */
useSession.subscribe((session, before) => {
  if (accountsConfigured && session.player?.id !== before.player?.id) {
    useDailyStreak.getState().serverSays(null);
  }
});
