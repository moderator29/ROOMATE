/**
 * Real days played: a count that only goes up. Whose number is shown:
 *
 * - Signed in: the server's figure for that account and no other. The last
 *   one is kept for when there is no answer, marked as not synced, and is
 *   cleared from the device when he signs out.
 * - A guest, where there are accounts: nothing.
 * - A build with no accounts at all: the device counts for itself.
 *
 * What a device holds can be edited, so it must never earn anything. Nothing
 * here pays, and nothing here speaks of coins.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { type DailyStreak, daysFromRuns, daysReached, keepDay, newDailyStreak } from '@roomate/sim';
import { useSession } from '../auth/session.ts';
import { keepDayPlayed, readDaysPlayed, serverCounted, zoneMinutes } from '../lib/streak.ts';
import { accountsConfigured } from '../lib/supabase.ts';

const STORAGE_KEY = 'roomate.days.v2';
/** One count for whoever was signed in: handed over once, and then gone. */
const OLD_KEY = 'roomate.streak.v1';

const count = z.number().int().nonnegative();

const playedSchema = z.object({ days: count, lastDay: z.number().int() });

/** Before it was a count, a save held the run of days and the best one. */
const oldSchema = z
  .object({ current: count, best: count, lastDay: z.number().int() })
  .transform(({ current, best, lastDay }): DailyStreak => ({
    days: daysFromRuns(current, best),
    lastDay,
  }));

/** The one count this device keeps, and whose it is: an account's, or its own. */
const keptSchema = playedSchema.extend({ of: z.string() });

/** The device's own count, in a build with no accounts at all. */
const DEVICE = 'device';

/** Whose count is showing. Null for a guest, and until the session is known. */
type Holder = string | null;

/** A milepost just reached, waiting for its card. It carries no coins: this count pays none. */
export interface ReachedMilepost {
  readonly days: number;
}

export type StreakSync = 'unsynced' | 'synced';

export interface DailyStreakStore {
  readonly streak: DailyStreak;
  /** Whether this is the server's own answer, just now. */
  readonly sync: StreakSync;
  /** Bumped when today is kept, so the chip can play its one pop. */
  readonly keptSeq: number;
  readonly milestones: readonly ReachedMilepost[];
  /** Read the server's figure for the account signed in. No day is kept. */
  readonly refresh: () => Promise<void>;
  /** A day was finished in the flat: count today, once. */
  readonly keep: () => Promise<void>;
  readonly dismissMilestone: () => void;
  readonly reset: () => void;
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

/** Kept here too, so a device that refuses storage still counts while the page is open. */
let kept = keptSchema.safeParse(readKey(STORAGE_KEY)).data ?? null;

function heldBy(holder: Holder): DailyStreak {
  if (holder === null || kept?.of !== holder) return newDailyStreak();
  return { days: kept.days, lastDay: kept.lastDay };
}

/** Keeps this one, in place of whoever's was kept before. */
function keepFor(holder: Holder, streak: DailyStreak): void {
  kept = holder === null ? null : { ...streak, of: holder };
  try {
    if (kept === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
  } catch {
    /* Storage refused: the count lasts as long as the page. */
  }
}

/**
 * The old single count goes to the account signed in now. With nobody signed
 * in it is dropped: the server still has it. Without accounts it is all
 * there is, so the device keeps it.
 */
function handOverOld(holder: Holder): void {
  const old = oldSchema.safeParse(readKey(OLD_KEY));
  try {
    window.localStorage.removeItem(OLD_KEY);
  } catch {
    return;
  }
  if (old.success && heldBy(holder).lastDay < 0) keepFor(holder, old.data);
}

function holderNow(): Holder {
  if (!accountsConfigured) return DEVICE;
  const { status, player } = useSession.getState();
  return status === 'signedIn' && player !== null ? `account:${player.id}` : null;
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

const milepostAt = (streak: DailyStreak): readonly ReachedMilepost[] =>
  daysReached(streak.days).at(-1)?.days === streak.days ? [{ days: streak.days }] : [];

/** Today, counted by this device, or null if it already was. */
function countHere(played: DailyStreak): DailyStreak | null {
  const now = Date.now();
  const { streak, kept: isNew } = keepDay(
    played,
    deviceDay(now, new Date(now).getTimezoneOffset()),
  );
  return isNew ? streak : null;
}

let holder: Holder = holderNow();
/* While the session is being read back nobody is known to be out: the old count waits. */
if (useSession.getState().status !== 'starting') handOverOld(holder);

export const useDailyStreak = create<DailyStreakStore>((set, get) => ({
  streak: heldBy(holder),
  sync: 'unsynced',
  keptSeq: 0,
  milestones: [],

  refresh: async () => {
    const asked = holder;
    if (asked === null || asked === DEVICE) return;
    const streak = await readDaysPlayed();
    /* Somebody else may be signed in by the time it answers. */
    if (streak === null || holder !== asked) return;
    keepFor(asked, streak);
    set({ streak, sync: 'synced' });
  },

  keep: async () => {
    const asked = holder;
    if (asked === null) return;
    const before = get().streak;
    const answer = asked === DEVICE ? null : await keepDayPlayed();
    const streak = asked === DEVICE ? countHere(before) : (answer?.streak ?? null);
    if (holder !== asked) return;
    if (streak === null) {
      if (asked !== DEVICE) set({ sync: 'unsynced' });
      return;
    }
    keepFor(asked, streak);
    const isNew = answer?.kept ?? true;
    /* His best run stands while a new one catches it up: the same number is not reached twice. */
    const reached = isNew && streak.days > before.days ? milepostAt(streak) : [];
    set({
      streak,
      sync: asked === DEVICE ? 'unsynced' : 'synced',
      keptSeq: isNew ? get().keptSeq + 1 : get().keptSeq,
      milestones: [...get().milestones, ...reached],
    });
  },

  dismissMilestone: () => {
    set({ milestones: get().milestones.slice(1) });
  },

  reset: () => {
    keepFor(null, newDailyStreak());
    set({ streak: newDailyStreak(), sync: 'unsynced', keptSeq: 0, milestones: [] });
  },
}));

/* Whoever signs in or out sees their own count, and only theirs. */
useSession.subscribe((session, before) => {
  if (session.status === 'starting') return;
  if (session.status === before.status && session.player?.id === before.player?.id) return;
  holder = holderNow();
  serverCounted(null);
  handOverOld(holder);
  /* What the last one left goes from the phone with them. */
  if (kept?.of !== holder) keepFor(null, newDailyStreak());
  useDailyStreak.setState({
    streak: heldBy(holder),
    sync: 'unsynced',
    keptSeq: 0,
    milestones: [],
  });
});
