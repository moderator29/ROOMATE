/**
 * Where a signed-in player's days played come from. This is the one place
 * that knows.
 *
 * The game server is to count them. Once an answer of its has carried a
 * count (`serverCounted`), that is the number, and the database is asked
 * nothing. Until then the old streak row is the number, the larger of its
 * two, and `keep_streak_day()` counts a finished day as it always did, so
 * nobody loses a day whichever goes live first.
 *
 * That function can still pay the old wallet. Nothing its answer says of a
 * payment is read here, so the game never speaks of one.
 */

import { z } from 'zod';
import { daysFromRuns, type DailyStreak } from '@roomate/sim';
import { supabase } from './supabase.ts';

const count = z.number().int().nonnegative();
const day = z.number().int();

const rowSchema = z
  .object({ current: count, best: count, last_day: day })
  .transform(({ current, best, last_day }): DailyStreak => ({
    days: daysFromRuns(current, best),
    lastDay: last_day,
  }));

const keptSchema = z
  .object({ current: count, best: count, lastDay: day, kept: z.boolean() })
  .transform(({ current, best, lastDay, kept }): KeptDay => ({
    streak: { days: daysFromRuns(current, best), lastDay },
    kept,
  }));

export interface KeptDay {
  readonly streak: DailyStreak;
  /** Whether this very call counted today. */
  readonly kept: boolean;
}

/** What the game server last said, for whoever is signed in. */
let counted: DailyStreak | null = null;

/**
 * Hands over the game server's own count, or null when somebody else signs
 * in. The purse answer that will carry it is still to come from the backend.
 */
export function serverCounted(streak: DailyStreak | null): void {
  counted = streak;
}

/** Minutes east of UTC, as the database counts them. */
export function zoneMinutes(offsetFromDate: number): number {
  return Math.max(-720, Math.min(840, -Math.round(offsetFromDate)));
}

/** What the server holds; null when there is none, no session or no sane answer. */
export async function readDaysPlayed(): Promise<DailyStreak | null> {
  if (counted !== null) return counted;
  const client = supabase();
  if (client === null) return null;
  try {
    const { data, error } = await client
      .from('streaks')
      .select('current, best, last_day')
      .maybeSingle();
    if (error !== null || data === null) return null;
    const parsed = rowSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    /* No connection: the last figure this device was given stands. */
    return null;
  }
}

/** A day was finished in the flat. Null when nothing was asked, or nothing sane came back. */
export async function keepDayPlayed(): Promise<KeptDay | null> {
  if (counted !== null) return null;
  const client = supabase();
  if (client === null) return null;
  try {
    const { data, error } = await client.rpc('keep_streak_day', {
      p_zone_minutes: zoneMinutes(new Date().getTimezoneOffset()),
    });
    if (error !== null) return null;
    const parsed = keptSchema.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
