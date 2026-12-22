/**
 * Where a signed-in player's days played are read from. This is the one
 * place that knows: when the game server counts them, it is read here
 * instead and nothing else changes.
 *
 * Today it is the old streak row, read and never written. Asking the
 * database to keep a day would count days in a row and pay a wallet play
 * cannot spend, so the game does not ask. Its larger number is where the
 * player's count starts.
 */

import { z } from 'zod';
import { daysFromRuns, type DailyStreak } from '@roomate/sim';
import { supabase } from './supabase.ts';

const count = z.number().int().nonnegative();

const rowSchema = z
  .object({ current: count, best: count, last_day: z.number().int() })
  .transform(({ current, best, last_day }): DailyStreak => ({
    days: daysFromRuns(current, best),
    lastDay: last_day,
  }));

/** Minutes east of UTC, as the database counts them. */
export function zoneMinutes(offsetFromDate: number): number {
  return Math.max(-720, Math.min(840, -Math.round(offsetFromDate)));
}

/** What the server holds; null when there is none, no session or no sane answer. */
export async function readDaysPlayed(): Promise<DailyStreak | null> {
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
    /* No connection: the device's own count stands. */
    return null;
  }
}
